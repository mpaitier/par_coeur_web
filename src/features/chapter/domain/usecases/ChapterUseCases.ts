import type { CourseRepository } from '../../../course/domain/repositories/CourseRepository'
import type { Chapter } from '../entities/Chapter'
import type { ChapterRepository } from '../repositories/ChapterRepository'

// A new chapter goes at the end of the course. It is public by default, so
// it is in the library right away when the course is. Same as
// AddChapterUseCase.kt. null for a blank title. teacherIds are chosen among
// the teachers of the course: the others are left out, and the order is the
// one of the course.
export class AddChapterUseCase {
  readonly #repository: ChapterRepository
  readonly #courseRepository: CourseRepository
  readonly #clock: () => number
  readonly #newId: () => string

  constructor(
    repository: ChapterRepository,
    courseRepository: CourseRepository,
    clock: () => number = Date.now,
    newId: () => string = () => crypto.randomUUID(),
  ) {
    this.#repository = repository
    this.#courseRepository = courseRepository
    this.#clock = clock
    this.#newId = newId
  }

  async execute(
    userId: string,
    courseId: string,
    title: string,
    sourceId = '',
    teacherIds: readonly string[] = [],
  ): Promise<Chapter | null> {
    const trimmed = title.trim()
    if (trimmed === '') return null
    const [chapters, courses] = await Promise.all([
      this.#repository.getChapters(userId),
      this.#courseRepository.getCourses(userId),
    ])
    const lastPosition = Math.max(
      0,
      ...chapters.filter((it) => it.courseId === courseId).map((it) => it.position),
    )
    const course = courses.find((it) => it.id === courseId)
    const chosen = new Set(teacherIds)
    const chapter: Chapter = {
      id: this.#newId(),
      courseId,
      title: trimmed,
      position: lastPosition + 1,
      createdAt: this.#clock(),
      teacherIds: (course?.teachers ?? []).map((it) => it.id).filter((id) => chosen.has(id)),
      isPublic: true,
      isShared: course?.isPublic === true,
      sourceId,
    }
    await this.#repository.addChapter(userId, chapter)
    return chapter
  }
}

export class RenameChapterUseCase {
  readonly #repository: ChapterRepository

  constructor(repository: ChapterRepository) {
    this.#repository = repository
  }

  // A blank title changes nothing
  async execute(userId: string, id: string, title: string): Promise<void> {
    const trimmed = title.trim()
    if (trimmed === '') return
    await this.#repository.renameChapter(userId, id, trimmed)
  }
}

export class SetChapterTeachersUseCase {
  readonly #repository: ChapterRepository

  constructor(repository: ChapterRepository) {
    this.#repository = repository
  }

  execute(userId: string, chapterId: string, teacherIds: readonly string[]): Promise<void> {
    return this.#repository.setTeachers(userId, chapterId, [...new Set(teacherIds)])
  }
}

// Saves the order chosen by the user: the first chapter of the list becomes
// number 1, and the course is then sorted by number
export class ReorderChaptersUseCase {
  readonly #repository: ChapterRepository
  readonly #courseRepository: CourseRepository

  constructor(repository: ChapterRepository, courseRepository: CourseRepository) {
    this.#repository = repository
    this.#courseRepository = courseRepository
  }

  async execute(userId: string, courseId: string, orderedIds: readonly string[]): Promise<void> {
    await this.#repository.reorderChapters(userId, orderedIds)
    await this.#courseRepository.updateChapterSortOrder(userId, courseId, 'NUMBER')
  }
}
