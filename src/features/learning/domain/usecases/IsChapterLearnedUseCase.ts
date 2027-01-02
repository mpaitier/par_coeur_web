import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import { isAllLearned } from '../entities/Mastery'
import { reviewStatsByChapter } from './reviewStats'

// Whether every definition and every flashcard of a chapter is learned, like
// the "Appris" badge of its card. Asked right after a review. Same as
// IsChapterLearnedUseCase.kt.
export class IsChapterLearnedUseCase {
  readonly #definitions: DefinitionRepository
  readonly #flashcards: FlashcardRepository

  constructor(definitions: DefinitionRepository, flashcards: FlashcardRepository) {
    this.#definitions = definitions
    this.#flashcards = flashcards
  }

  async execute(userId: string, chapterId: string): Promise<boolean> {
    const [definitions, flashcards] = await Promise.all([
      this.#definitions.getDefinitions(userId),
      this.#flashcards.getFlashcards(userId),
    ])
    const stats = reviewStatsByChapter(definitions, flashcards).get(chapterId)
    return stats !== undefined && isAllLearned(stats.mastery)
  }
}
