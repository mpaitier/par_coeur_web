import type { VisibilityChange } from '../../../../core/utils/visibility'
import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import type { CourseRepository } from '../../../course/domain/repositories/CourseRepository'
import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'

// Repositories of everything that can be shared
export interface ShareableRepositories {
  readonly courseRepository: CourseRepository
  readonly chapterRepository: ChapterRepository
  readonly definitionRepository: DefinitionRepository
  readonly flashcardRepository: FlashcardRepository
}

interface Shareable {
  readonly id: string
  readonly chapterId: string
  readonly isPublic: boolean
  readonly isShared: boolean
}

// The definitions or flashcards of some chapters follow them: shared when
// their chapter is shared and they are public, each keeping its own choice.
// Only those that change are listed.
function followChapters(
  items: readonly Shareable[],
  chapterShared: ReadonlyMap<string, boolean>,
): VisibilityChange[] {
  return items.flatMap((item) => {
    const shared = chapterShared.get(item.chapterId)
    if (shared === undefined) return []
    const isShared = shared && item.isPublic
    return isShared === item.isShared ? [] : [{ id: item.id, isPublic: item.isPublic, isShared }]
  })
}

async function shareContentOf(
  repositories: ShareableRepositories,
  userId: string,
  chapterShared: ReadonlyMap<string, boolean>,
) {
  const [definitions, flashcards] = await Promise.all([
    repositories.definitionRepository.getDefinitions(userId),
    repositories.flashcardRepository.getFlashcards(userId),
  ])
  await Promise.all([
    repositories.definitionRepository.updateVisibility(
      userId,
      followChapters(definitions, chapterShared),
    ),
    repositories.flashcardRepository.updateVisibility(
      userId,
      followChapters(flashcards, chapterShared),
    ),
  ])
}

// Making a course public shares its chapters, definitions and flashcards,
// except the private ones. Making it private takes everything out of the
// library, but each item keeps its own choice for next time. Same as
// SetCourseVisibilityUseCase.kt.
export class SetCourseVisibilityUseCase {
  readonly #repositories: ShareableRepositories

  constructor(repositories: ShareableRepositories) {
    this.#repositories = repositories
  }

  async execute(userId: string, courseId: string, isPublic: boolean): Promise<void> {
    await this.#repositories.courseRepository.setVisibility(userId, courseId, isPublic)
    const chapters = (await this.#repositories.chapterRepository.getChapters(userId)).filter(
      (it) => it.courseId === courseId,
    )
    const chapterShared = new Map(chapters.map((it) => [it.id, isPublic && it.isPublic]))
    await this.#repositories.chapterRepository.updateVisibility(
      userId,
      chapters.flatMap((chapter) => {
        const isShared = chapterShared.get(chapter.id) ?? false
        return isShared === chapter.isShared
          ? []
          : [{ id: chapter.id, isPublic: chapter.isPublic, isShared }]
      }),
    )
    await shareContentOf(this.#repositories, userId, chapterShared)
  }
}

// A public chapter is only in the library when its course is public too.
// Its definitions and flashcards follow it, except the private ones.
export class SetChapterVisibilityUseCase {
  readonly #repositories: ShareableRepositories

  constructor(repositories: ShareableRepositories) {
    this.#repositories = repositories
  }

  async execute(userId: string, chapterId: string, isPublic: boolean): Promise<void> {
    const chapter = (await this.#repositories.chapterRepository.getChapters(userId)).find(
      (it) => it.id === chapterId,
    )
    if (!chapter) return
    const course = (await this.#repositories.courseRepository.getCourses(userId)).find(
      (it) => it.id === chapter.courseId,
    )
    const isShared = (course?.isPublic ?? false) && isPublic
    await this.#repositories.chapterRepository.updateVisibility(userId, [
      { id: chapterId, isPublic, isShared },
    ])
    await shareContentOf(this.#repositories, userId, new Map([[chapterId, isShared]]))
  }
}

async function isChapterShared(
  repositories: ShareableRepositories,
  userId: string,
  chapterId: string,
): Promise<boolean> {
  const chapters = await repositories.chapterRepository.getChapters(userId)
  return chapters.find((it) => it.id === chapterId)?.isShared ?? false
}

// A public definition is only in the library when its chapter is shared
export class SetDefinitionVisibilityUseCase {
  readonly #repositories: ShareableRepositories

  constructor(repositories: ShareableRepositories) {
    this.#repositories = repositories
  }

  async execute(userId: string, definitionId: string, isPublic: boolean): Promise<void> {
    const definition = (await this.#repositories.definitionRepository.getDefinitions(userId)).find(
      (it) => it.id === definitionId,
    )
    if (!definition) return
    const shared = await isChapterShared(this.#repositories, userId, definition.chapterId)
    await this.#repositories.definitionRepository.updateVisibility(userId, [
      { id: definitionId, isPublic, isShared: shared && isPublic },
    ])
  }
}

// Same for a flashcard
export class SetFlashcardVisibilityUseCase {
  readonly #repositories: ShareableRepositories

  constructor(repositories: ShareableRepositories) {
    this.#repositories = repositories
  }

  async execute(userId: string, flashcardId: string, isPublic: boolean): Promise<void> {
    const flashcard = (await this.#repositories.flashcardRepository.getFlashcards(userId)).find(
      (it) => it.id === flashcardId,
    )
    if (!flashcard) return
    const shared = await isChapterShared(this.#repositories, userId, flashcard.chapterId)
    await this.#repositories.flashcardRepository.updateVisibility(userId, [
      { id: flashcardId, isPublic, isShared: shared && isPublic },
    ])
  }
}
