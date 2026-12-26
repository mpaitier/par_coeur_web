import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import type { CourseRepository } from '../../../course/domain/repositories/CourseRepository'
import type { DeadlineRepository } from '../../../deadline/domain/repositories/DeadlineRepository'
import type { NewDefinition } from '../../../definition/domain/entities/Definition'
import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import { linkImage, type ElementImage } from '../../../image/domain/entities/ElementImage'
import { roomInQuota, type ImageQuota } from '../../../image/domain/entities/ImageQuota'
import type { ImageRepository } from '../../../image/domain/repositories/ImageRepository'
import type { ImageUsageRepository } from '../../../image/domain/repositories/ImageUsageRepository'
import { GetImageQuotaUseCase } from '../../../image/domain/usecases/ImageUseCases'
import type { YearRepository } from '../../../year/domain/repositories/YearRepository'
import type { AccountBackup, ImportSummary } from '../entities/AccountBackup'

export interface ImportTargets {
  readonly years: YearRepository
  readonly courses: CourseRepository
  readonly chapters: ChapterRepository
  readonly definitions: DefinitionRepository
  readonly flashcards: FlashcardRepository
  readonly deadlines: DeadlineRepository
  readonly images: ImageRepository
  readonly imageUsage: ImageUsageRepository
}

// Recreates a backup in the account, next to what is already there: nothing
// is replaced or deleted. Everything gets new ids, with its progress (levels,
// exercises, reviews). The courses come back unpublished, like a copy from the
// library; chapters, definitions and flashcards keep their own choice
// (isPublic), which only matters once their course is published again, and
// are not in the library until then. An element whose parent is missing from
// the file is left out. Same as ImportBackupUseCase.kt.
export class ImportBackupUseCase {
  readonly #targets: ImportTargets
  readonly #newId: () => string
  readonly #clock: () => number

  constructor(
    targets: ImportTargets,
    newId: () => string = () => crypto.randomUUID(),
    clock: () => number = Date.now,
  ) {
    this.#targets = targets
    this.#newId = newId
    this.#clock = clock
  }

  async execute(userId: string, backup: AccountBackup): Promise<ImportSummary> {
    const t = this.#targets
    const getQuota = new GetImageQuotaUseCase(t.definitions, t.flashcards, t.imageUsage)
    const images = new ImageImport(userId, t, backup.imageFiles, await getQuota.execute(userId))

    const yearIds = new Map(backup.years.map((it) => [it.id, this.#newId()]))
    for (const year of backup.years) {
      await t.years.addYear(userId, { ...year, id: yearIds.get(year.id) ?? this.#newId() })
    }

    const courseIds = new Map<string, string>()
    for (const course of backup.courses) {
      const id = this.#newId()
      courseIds.set(course.id, id)
      const yearId = yearIds.get(course.yearId)
      await t.courses.addCourse(userId, {
        ...course,
        id,
        isPublic: false,
        sourceId: '',
        yearId: yearId ?? '',
        period: yearId === undefined ? 0 : course.period,
      })
    }

    const chapterIds = new Map<string, string>()
    for (const chapter of backup.chapters) {
      const courseId = courseIds.get(chapter.courseId)
      if (courseId === undefined) continue
      const id = this.#newId()
      chapterIds.set(chapter.id, id)
      // The teachers keep their ids in the copied course, so the chapter
      // stays linked to them
      await t.chapters.addChapter(userId, {
        ...chapter,
        id,
        courseId,
        createdAt: chapter.createdAt > 0 ? chapter.createdAt : this.#clock(),
        isShared: false,
        sourceId: '',
      })
    }

    const definitions: NewDefinition[] = []
    for (const definition of backup.definitions) {
      const chapterId = chapterIds.get(definition.chapterId)
      if (chapterId === undefined) continue
      definitions.push({
        ...definition,
        id: this.#newId(),
        chapterId,
        isShared: false,
        sourceId: '',
        images: await images.restoreAll(definition.images),
      })
    }
    await t.definitions.addDefinitions(userId, definitions)

    const flashcards: Flashcard[] = []
    for (const flashcard of backup.flashcards) {
      const chapterId = chapterIds.get(flashcard.chapterId)
      if (chapterId === undefined) continue
      flashcards.push({
        ...flashcard,
        id: this.#newId(),
        chapterId,
        isShared: false,
        sourceId: '',
        createdAt: flashcard.createdAt > 0 ? flashcard.createdAt : this.#clock(),
        images: await images.restoreAll(flashcard.images),
      })
    }
    await t.flashcards.addFlashcards(userId, flashcards)

    let deadlineCount = 0
    for (const deadline of backup.deadlines) {
      const courseId = courseIds.get(deadline.courseId)
      if (courseId === undefined) continue
      await t.deadlines.addDeadline(userId, {
        ...deadline,
        id: this.#newId(),
        courseId,
        chapterIds: deadline.chapterIds.flatMap((id) => {
          const mapped = chapterIds.get(id)
          return mapped === undefined ? [] : [mapped]
        }),
      })
      deadlineCount += 1
    }

    return {
      years: backup.years.length,
      courses: courseIds.size,
      chapters: chapterIds.size,
      definitions: definitions.length,
      flashcards: flashcards.length,
      deadlines: deadlineCount,
      uploadedImages: images.uploaded,
      linkedImages: images.linked,
    }
  }
}

// A link stays a link. A stored image is sent again from its file in the ZIP
// while the limit of the user allows it; otherwise (JSON only, limit reached,
// failed upload) it becomes a link to its former address, which keeps working
// as long as the old file exists.
class ImageImport {
  uploaded = 0
  linked = 0
  readonly #userId: string
  readonly #targets: ImportTargets
  readonly #files: ReadonlyMap<string, Blob>
  #quota: ImageQuota

  constructor(
    userId: string,
    targets: ImportTargets,
    files: ReadonlyMap<string, Blob>,
    quota: ImageQuota,
  ) {
    this.#userId = userId
    this.#targets = targets
    this.#files = files
    this.#quota = quota
  }

  async restoreAll(images: readonly ElementImage[]): Promise<ElementImage[]> {
    const restored: ElementImage[] = []
    for (const image of images) restored.push(await this.#restore(image))
    return restored
  }

  async #restore(image: ElementImage): Promise<ElementImage> {
    if (image.origin === 'LINK') return image
    const file = this.#files.get(image.url)
    if (file && roomInQuota(this.#quota) > 0) {
      try {
        const sent = await this.#targets.images.upload(this.#userId, file)
        const { sentThisWeek, stored } = this.#quota
        this.#quota = { sentThisWeek: sentThisWeek + 1, stored: stored + 1 }
        await this.#targets.imageUsage.recordSent(this.#userId, 1)
        this.uploaded += 1
        return sent
      } catch {
        // Kept as a link below
      }
    }
    this.linked += 1
    return linkImage(image.url)
  }
}
