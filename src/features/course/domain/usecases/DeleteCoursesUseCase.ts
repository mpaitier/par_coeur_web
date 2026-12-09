import { DeleteChaptersUseCase } from '../../../chapter/domain/usecases/DeleteChaptersUseCase'
import type { ChapterCascadeRepositories } from '../../../chapter/domain/usecases/DeleteChaptersUseCase'
import type { CourseRepository } from '../repositories/CourseRepository'

export interface CascadeRepositories extends ChapterCascadeRepositories {
  readonly courseRepository: CourseRepository
}

// Deleting courses also deletes their deadlines and their chapters, with
// everything below them (see DeleteChaptersUseCase), like
// DeleteCourseUseCase.kt. Their library entries go too. The courses
// themselves go last, so an interrupted deletion can be started again.
export class DeleteCoursesUseCase {
  readonly #repositories: CascadeRepositories
  readonly #deleteChapters: DeleteChaptersUseCase

  constructor(repositories: CascadeRepositories) {
    this.#repositories = repositories
    this.#deleteChapters = new DeleteChaptersUseCase(repositories)
  }

  async execute(userId: string, courseIds: ReadonlySet<string>): Promise<void> {
    if (courseIds.size === 0) return
    const { courseRepository, chapterRepository, deadlineRepository, libraryEntryRepository } =
      this.#repositories
    const [chapters, deadlines] = await Promise.all([
      chapterRepository.getChapters(userId),
      deadlineRepository.getDeadlines(userId),
    ])
    await libraryEntryRepository.deleteEntriesOf(userId, courseIds)
    // The deadlines first: they would otherwise be rewritten without the
    // deleted chapters, just before being deleted
    await deadlineRepository.deleteDeadlines(
      userId,
      new Set(deadlines.filter((it) => courseIds.has(it.courseId)).map((it) => it.id)),
    )
    await this.#deleteChapters.execute(
      userId,
      new Set(chapters.filter((it) => courseIds.has(it.courseId)).map((it) => it.id)),
    )
    await courseRepository.deleteCourses(userId, courseIds)
  }
}
