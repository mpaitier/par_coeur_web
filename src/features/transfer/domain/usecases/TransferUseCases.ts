import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import type { CourseRepository } from '../../../course/domain/repositories/CourseRepository'
import type { NewDefinition } from '../../../definition/domain/entities/Definition'
import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import { UpdateDefinitionUseCase } from '../../../definition/domain/usecases/DefinitionUseCases'
import { NO_EXTRAS, type Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import { UpdateFlashcardUseCase } from '../../../flashcard/domain/usecases/FlashcardUseCases'
import {
  EXPORT_FORMAT_EXTENSIONS,
  type CourseExport,
  type ExportFile,
  type ExportFormat,
  type TermEntry,
  type TermImportPlan,
  type TermImportResult,
  type TransferKind,
} from '../entities/TermList'
import { formatTermList } from './formatTermList'

// Carries out a plan in a chapter, in the order of the list, like
// ImportTermsUseCase.kt. New elements are created like by hand: public, in
// the library when the chapter is, without progress. They are added in one
// write, the definitions dated in the order of the list by their repository,
// the flashcards one millisecond apart. A replaced element keeps its progress
// and its images.
export class ImportTermsUseCase {
  readonly #definitions: DefinitionRepository
  readonly #flashcards: FlashcardRepository
  readonly #chapters: ChapterRepository
  readonly #updateDefinition: UpdateDefinitionUseCase
  readonly #updateFlashcard: UpdateFlashcardUseCase
  readonly #newId: () => string
  readonly #clock: () => number

  constructor(
    definitions: DefinitionRepository,
    flashcards: FlashcardRepository,
    chapters: ChapterRepository,
    newId: () => string = () => crypto.randomUUID(),
    clock: () => number = Date.now,
  ) {
    this.#definitions = definitions
    this.#flashcards = flashcards
    this.#chapters = chapters
    this.#updateDefinition = new UpdateDefinitionUseCase(definitions)
    this.#updateFlashcard = new UpdateFlashcardUseCase(flashcards)
    this.#newId = newId
    this.#clock = clock
  }

  async execute(
    userId: string,
    chapterId: string,
    kind: TransferKind,
    plan: TermImportPlan,
  ): Promise<TermImportResult> {
    const chapters = await this.#chapters.getChapters(userId)
    const isShared = chapters.find((it) => it.id === chapterId)?.isShared === true
    const additions = plan.additions
      .map((entry) => ({ term: entry.term.trim(), content: entry.content.trim() }))
      .filter((entry) => entry.term !== '' && entry.content !== '')
    if (kind === 'DEFINITIONS') {
      await this.#definitions.addDefinitions(
        userId,
        additions.map((entry): NewDefinition => ({
          id: this.#newId(),
          chapterId,
          term: entry.term,
          content: entry.content,
          isPublic: true,
          isShared,
          sourceId: '',
          images: [],
          level: 'NOT_STARTED',
          practiceDates: [],
        })),
      )
      for (const it of plan.replacements) {
        await this.#updateDefinition.execute(userId, it.id, it.term, it.content)
      }
    } else {
      const now = this.#clock()
      await this.#flashcards.addFlashcards(
        userId,
        additions.map((entry, index): Flashcard => ({
          id: this.#newId(),
          chapterId,
          question: entry.term,
          answer: entry.content,
          ...NO_EXTRAS,
          reviews: [],
          isPublic: true,
          isShared,
          sourceId: '',
          createdAt: now + index,
          images: [],
        })),
      )
      for (const it of plan.replacements) {
        await this.#updateFlashcard.execute(userId, it.id, it.term, it.content)
      }
    }
    return { added: additions.length, replaced: plan.replacements.length }
  }
}

const KIND_LABELS: Record<TransferKind, string> = {
  DEFINITIONS: 'définitions',
  FLASHCARDS: 'flashcards',
}

// Lists the definitions (term, text) or the flashcards (question, answer) of
// a chapter or a course, in the order of the app. The images and the progress
// stay out. The names of the files are in French. Same as
// BuildTermExportUseCase.kt.
export class BuildTermExportUseCase {
  readonly #courses: CourseRepository
  readonly #chapters: ChapterRepository
  readonly #definitions: DefinitionRepository
  readonly #flashcards: FlashcardRepository

  constructor(
    courses: CourseRepository,
    chapters: ChapterRepository,
    definitions: DefinitionRepository,
    flashcards: FlashcardRepository,
  ) {
    this.#courses = courses
    this.#chapters = chapters
    this.#definitions = definitions
    this.#flashcards = flashcards
  }

  // null when the chapter has nothing of this kind
  async chapter(
    userId: string,
    chapterId: string,
    kind: TransferKind,
    format: ExportFormat,
  ): Promise<ExportFile | null> {
    const chapter = (await this.#chapters.getChapters(userId)).find((it) => it.id === chapterId)
    if (chapter === undefined) return null
    const entries = (await this.#entriesByChapter(userId, kind)).get(chapterId) ?? []
    if (entries.length === 0) return null
    return {
      name: `${chapter.title} - ${KIND_LABELS[kind]}`,
      extension: EXPORT_FORMAT_EXTENSIONS[format],
      content: formatTermList(entries, format),
    }
  }

  // One file per chapter, numbered in the order of the course ("02 -
  // Limites"); null when no chapter has anything of this kind
  async course(
    userId: string,
    courseId: string,
    kind: TransferKind,
    format: ExportFormat,
  ): Promise<CourseExport | null> {
    const course = (await this.#courses.getCourses(userId)).find((it) => it.id === courseId)
    if (course === undefined) return null
    const entries = await this.#entriesByChapter(userId, kind)
    const chapters = (await this.#chapters.getChapters(userId))
      .filter((it) => it.courseId === courseId)
      .sort((a, b) => a.position - b.position)
    const files: ExportFile[] = []
    chapters.forEach((chapter, index) => {
      const list = entries.get(chapter.id) ?? []
      if (list.length === 0) return
      files.push({
        name: `${String(index + 1).padStart(2, '0')} - ${chapter.title}`,
        extension: EXPORT_FORMAT_EXTENSIONS[format],
        content: formatTermList(list, format),
      })
    })
    if (files.length === 0) return null
    return { name: `${course.name} - ${KIND_LABELS[kind]}`, files }
  }

  async #entriesByChapter(userId: string, kind: TransferKind): Promise<Map<string, TermEntry[]>> {
    const items =
      kind === 'DEFINITIONS'
        ? (await this.#definitions.getDefinitions(userId)).map((it) => ({
            chapterId: it.chapterId,
            entry: { term: it.term, content: it.content },
          }))
        : (await this.#flashcards.getFlashcards(userId)).map((it) => ({
            chapterId: it.chapterId,
            entry: { term: it.question, content: it.answer },
          }))
    const byChapter = new Map<string, TermEntry[]>()
    for (const { chapterId, entry } of items) {
      const list = byChapter.get(chapterId)
      if (list) list.push(entry)
      else byChapter.set(chapterId, [entry])
    }
    return byChapter
  }
}
