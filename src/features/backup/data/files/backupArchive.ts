import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import type { NewDefinition } from '../../../definition/domain/entities/Definition'
import type { Flashcard, FlashcardResult } from '../../../flashcard/domain/entities/Flashcard'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import { completedLevels } from '../../../learning/domain/entities/LearningLevel'
import {
  placeKey,
  type AccountBackup,
  type BackupFolderNames,
} from '../../domain/entities/AccountBackup'
import { toBackupModel } from '../models/BackupModel'

// Name of the JSON inside the ZIP, read again by an import
export const BACKUP_JSON_NAME = 'par-coeur.json'
const IMAGES_FOLDER = 'images'
const MAX_NAME_LENGTH = 60

// One file of the ZIP: a text written as is, or a stored image to download
export type ArchiveEntry =
  | { readonly kind: 'text'; readonly path: string; readonly content: string }
  | { readonly kind: 'image'; readonly path: string; readonly url: string }

// The JSON of a backup, indented like the export of the app (4 spaces)
export const backupJsonText = (
  backup: AccountBackup,
  imagePaths: ReadonlyMap<string, string> = new Map(),
): string => JSON.stringify(toBackupModel(backup, imagePaths), null, 4)

// Content of the ZIP, without touching the network. Same tree and same texts
// as buildArchive in BackupArchive.kt:
//   par-coeur.json                        everything, to import again
//   L1 · S1/Maths/01 - Limites - définitions.md
//   L1 · S1/Maths/01 - Limites - flashcards.md
//   L1 · S1/Maths/échéances.md
//   images/1.jpg                          the images sent to Firebase
export function buildArchive(backup: AccountBackup, folders: BackupFolderNames): ArchiveEntry[] {
  const imagePaths = new Map<string, string>()
  for (const image of [
    ...backup.definitions.flatMap((it) => it.images),
    ...backup.flashcards.flatMap((it) => it.images),
  ]) {
    if (image.origin !== 'LINK' && !imagePaths.has(image.url)) {
      imagePaths.set(image.url, `${IMAGES_FOLDER}/${imagePaths.size + 1}.jpg`)
    }
  }

  const entries: ArchiveEntry[] = [
    { kind: 'text', path: BACKUP_JSON_NAME, content: backupJsonText(backup, imagePaths) },
  ]

  const chaptersByCourse = groupBy(backup.chapters, (it) => it.courseId)
  const definitionsByChapter = groupBy(backup.definitions, (it) => it.chapterId)
  const flashcardsByChapter = groupBy(backup.flashcards, (it) => it.chapterId)
  const deadlinesByCourse = groupBy(backup.deadlines, (it) => it.courseId)
  const titles = new Map(backup.chapters.map((it) => [it.id, it.title]))
  const placeNames = new UniqueNames()
  const courseNames = new Map<string, UniqueNames>()

  for (const course of backup.courses) {
    const place =
      course.yearId === '' ? undefined : folders.places.get(placeKey(course.yearId, course.period))
    const placeFolder = placeNames.folder(place ?? folders.unplaced)
    let names = courseNames.get(placeFolder)
    if (!names) {
      names = new UniqueNames()
      courseNames.set(placeFolder, names)
    }
    const courseFolder = `${placeFolder}/${names.name(course.name)}`
    const fileNames = new UniqueNames()

    const chapters = [...(chaptersByCourse.get(course.id) ?? [])].sort(
      (a, b) => a.position - b.position,
    )
    chapters.forEach((chapter, index) => {
      const prefix = `${String(index + 1).padStart(2, '0')} - ${chapter.title}`
      const definitions = definitionsByChapter.get(chapter.id) ?? []
      if (definitions.length > 0) {
        entries.push({
          kind: 'text',
          path: `${courseFolder}/${fileNames.name(`${prefix} - définitions`, '.md')}`,
          content: definitionsMarkdown(course, chapter, definitions, imagePaths),
        })
      }
      const flashcards = flashcardsByChapter.get(chapter.id) ?? []
      if (flashcards.length > 0) {
        entries.push({
          kind: 'text',
          path: `${courseFolder}/${fileNames.name(`${prefix} - flashcards`, '.md')}`,
          content: flashcardsMarkdown(course, chapter, flashcards, imagePaths),
        })
      }
    })

    const deadlines = [...(deadlinesByCourse.get(course.id) ?? [])].sort((a, b) =>
      a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
    )
    if (deadlines.length > 0) {
      let content = `# ${course.name} : échéances\n`
      for (const deadline of deadlines) {
        content += `\n- ${deadline.date} : ${deadline.title}\n`
        for (const id of deadline.chapterIds) {
          const title = titles.get(id)
          if (title !== undefined) content += `  - ${title}\n`
        }
      }
      entries.push({
        kind: 'text',
        path: `${courseFolder}/${fileNames.name('échéances', '.md')}`,
        content,
      })
    }
  }

  for (const [url, path] of imagePaths) entries.push({ kind: 'image', path, url })
  return entries
}

function groupBy<T>(items: readonly T[], key: (item: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const item of items) {
    const group = groups.get(key(item))
    if (group) group.push(item)
    else groups.set(key(item), [item])
  }
  return groups
}

// The files of a chapter are two folders deep: the images are two levels up
const imageMarkdown = (images: readonly ElementImage[], paths: ReadonlyMap<string, string>) =>
  images
    .map((image) => {
      const path = paths.get(image.url)
      return `![](${path === undefined ? image.url : `../../${path}`})`
    })
    .join('\n')

function definitionsMarkdown(
  course: Course,
  chapter: Chapter,
  definitions: readonly NewDefinition[],
  imagePaths: ReadonlyMap<string, string>,
): string {
  let text = `# ${course.name} : ${chapter.title}\n`
  for (const definition of definitions) {
    text += `\n## ${definition.term}\n\n${definition.content.trim()}\n`
    if (definition.images.length > 0) {
      text += `\n${imageMarkdown(definition.images, imagePaths)}\n`
    }
    const last = definition.practiceDates.length > 0 ? Math.max(...definition.practiceDates) : null
    const practiced = last === null ? '' : `, dernier exercice le ${day(last)}`
    text += `\n_Niveau ${completedLevels(definition.level)}/4${practiced}_\n`
  }
  return text
}

function flashcardsMarkdown(
  course: Course,
  chapter: Chapter,
  flashcards: readonly Flashcard[],
  imagePaths: ReadonlyMap<string, string>,
): string {
  let text = `# ${course.name} : ${chapter.title}\n`
  for (const flashcard of flashcards) {
    text += `\n## ${flashcard.question.trim()}\n\n${flashcard.answer.trim()}\n`
    if (flashcard.images.length > 0) {
      text += `\n${imageMarkdown(flashcard.images, imagePaths)}\n`
    }
    const review = flashcard.reviews.at(-1)
    if (review) {
      text += `\n_Dernière révision le ${day(review.reviewedAt)} : ${RESULT_LABELS[review.result]}_\n`
    }
  }
  return text
}

const RESULT_LABELS: Record<FlashcardResult, string> = {
  RIGHT: 'su',
  HINT: 'su avec l’indice',
  ALMOST: 'presque',
  WRONG: 'à revoir',
}

// Local date, "2027-01-15"
function day(millis: number): string {
  const date = new Date(millis)
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Names valid on Windows, macOS and Android, different among the files of one
// folder (case ignored)
class UniqueNames {
  readonly #used = new Set<string>()
  readonly #folders = new Map<string, string>()

  // The same label always gives the same folder
  folder(label: string): string {
    let folder = this.#folders.get(label)
    if (folder === undefined) {
      folder = this.name(label)
      this.#folders.set(label, folder)
    }
    return folder
  }

  name(label: string, extension = ''): string {
    const base = safeFileName(label)
    let candidate = base + extension
    let number = 2
    while (this.#used.has(candidate.toLowerCase())) {
      candidate = `${base} (${number})${extension}`
      number += 1
    }
    this.#used.add(candidate.toLowerCase())
    return candidate
  }
}

export function safeFileName(label: string): string {
  const name = label
    .replace(/[\\/:*?"<>|\p{Cc}]/gu, '_')
    .trim()
    .slice(0, MAX_NAME_LENGTH)
    .replace(/[. ]+$/, '')
  return name === '' ? 'Sans titre' : name
}
