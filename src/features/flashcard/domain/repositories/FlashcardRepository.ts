import type { VisibilityChange } from '../../../../core/utils/visibility'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import type { Flashcard, FlashcardExtras, FlashcardResult } from '../entities/Flashcard'

export interface FlashcardRepository {
  // Flashcards of every chapter, with the history of the user
  observeFlashcards(
    userId: string,
    listener: (flashcards: readonly Flashcard[]) => void,
  ): () => void
  getFlashcards(userId: string): Promise<readonly Flashcard[]>
  // A new flashcard has no history document until its first review
  addFlashcard(userId: string, flashcard: Flashcard): Promise<void>
  // Adds many flashcards at once (an import), with a history document for
  // those already reviewed
  addFlashcards(userId: string, flashcards: readonly Flashcard[]): Promise<void>
  // Changes the question and the answer; the history is kept
  updateVisibility(userId: string, changes: readonly VisibilityChange[]): Promise<void>
  // Changes the question and the answer, and the images and the optional
  // texts when given
  updateFlashcard(
    userId: string,
    id: string,
    question: string,
    answer: string,
    images?: readonly ElementImage[],
    extras?: FlashcardExtras,
  ): Promise<void>
  // Adds a review at the end of the history
  recordReview(
    userId: string,
    id: string,
    result: FlashcardResult,
    reviewedAt: number,
  ): Promise<void>
  // Changes the result of the last review and keeps its date. Nothing happens
  // without a review.
  correctLastReview(userId: string, id: string, result: FlashcardResult): Promise<void>
  // Deletes the flashcards and their history
  deleteFlashcards(userId: string, ids: ReadonlySet<string>): Promise<void>
}
