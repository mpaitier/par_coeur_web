import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import type { DeadlineRepository } from '../../../deadline/domain/repositories/DeadlineRepository'
import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import type { LibraryEntryRepository } from '../../../library/domain/repositories/LibraryEntryRepository'
import type { CourseRepository } from '../repositories/CourseRepository'

export interface CascadeRepositories {
  readonly courseRepository: CourseRepository
  readonly chapterRepository: ChapterRepository
  readonly definitionRepository: DefinitionRepository
  readonly flashcardRepository: FlashcardRepository
  readonly deadlineRepository: DeadlineRepository
  readonly libraryEntryRepository: LibraryEntryRepository
}

// Deleting courses also deletes their chapters with the definitions (and
// progress) and flashcards (and history) of those chapters, and their
// deadlines, like DeleteCourseUseCase and DeleteChapterUseCase on Android.
// Their library entries go too, without waiting for the next library sync.
// One batch per collection; the course itself goes last, so an interrupted
// deletion can be started again from the course.
export class DeleteCoursesUseCase {
  readonly #repositories: CascadeRepositories

  constructor(repositories: CascadeRepositories) {
    this.#repositories = repositories
  }

  async execute(userId: string, courseIds: ReadonlySet<string>): Promise<void> {
    if (courseIds.size === 0) return
    const {
      courseRepository,
      chapterRepository,
      definitionRepository,
      flashcardRepository,
      deadlineRepository,
      libraryEntryRepository,
    } = this.#repositories
    const [chapters, definitions, flashcards, deadlines] = await Promise.all([
      chapterRepository.getChapters(userId),
      definitionRepository.getDefinitions(userId),
      flashcardRepository.getFlashcards(userId),
      deadlineRepository.getDeadlines(userId),
    ])
    const chapterIds = new Set(
      chapters.filter((it) => courseIds.has(it.courseId)).map((it) => it.id),
    )
    const definitionIds = new Set(
      definitions.filter((it) => chapterIds.has(it.chapterId)).map((it) => it.id),
    )
    const flashcardIds = new Set(
      flashcards.filter((it) => chapterIds.has(it.chapterId)).map((it) => it.id),
    )
    const deadlineIds = new Set(
      deadlines.filter((it) => courseIds.has(it.courseId)).map((it) => it.id),
    )

    await libraryEntryRepository.deleteEntriesOf(
      userId,
      new Set([...courseIds, ...chapterIds, ...definitionIds, ...flashcardIds]),
    )
    await deadlineRepository.deleteDeadlines(userId, deadlineIds)
    await definitionRepository.deleteDefinitions(userId, definitionIds)
    await flashcardRepository.deleteFlashcards(userId, flashcardIds)
    await chapterRepository.deleteChapters(userId, chapterIds)
    await courseRepository.deleteCourses(userId, courseIds)
  }
}
