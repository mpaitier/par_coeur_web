import type { DeadlineRepository } from '../../../deadline/domain/repositories/DeadlineRepository'
import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import type { LibraryEntryRepository } from '../../../library/domain/repositories/LibraryEntryRepository'
import type { ChapterRepository } from '../repositories/ChapterRepository'

export interface ChapterCascadeRepositories {
  readonly chapterRepository: ChapterRepository
  readonly definitionRepository: DefinitionRepository
  readonly flashcardRepository: FlashcardRepository
  readonly deadlineRepository: DeadlineRepository
  readonly libraryEntryRepository: LibraryEntryRepository
}

// Deleting chapters also deletes their definitions (and progress) and
// flashcards (and history), and takes them out of the deadlines, like
// DeleteChapterUseCase.kt. Their library entries go too, without waiting for
// the next library sync. The chapters themselves go last, so an interrupted
// deletion can be started again.
export class DeleteChaptersUseCase {
  readonly #repositories: ChapterCascadeRepositories

  constructor(repositories: ChapterCascadeRepositories) {
    this.#repositories = repositories
  }

  async execute(userId: string, chapterIds: ReadonlySet<string>): Promise<void> {
    if (chapterIds.size === 0) return
    const {
      chapterRepository,
      definitionRepository,
      flashcardRepository,
      deadlineRepository,
      libraryEntryRepository,
    } = this.#repositories
    const [definitions, flashcards] = await Promise.all([
      definitionRepository.getDefinitions(userId),
      flashcardRepository.getFlashcards(userId),
    ])
    const definitionIds = new Set(
      definitions.filter((it) => chapterIds.has(it.chapterId)).map((it) => it.id),
    )
    const flashcardIds = new Set(
      flashcards.filter((it) => chapterIds.has(it.chapterId)).map((it) => it.id),
    )
    await libraryEntryRepository.deleteEntriesOf(
      userId,
      new Set([...chapterIds, ...definitionIds, ...flashcardIds]),
    )
    await deadlineRepository.removeChapters(userId, chapterIds)
    await definitionRepository.deleteDefinitions(userId, definitionIds)
    await flashcardRepository.deleteFlashcards(userId, flashcardIds)
    await chapterRepository.deleteChapters(userId, chapterIds)
  }
}
