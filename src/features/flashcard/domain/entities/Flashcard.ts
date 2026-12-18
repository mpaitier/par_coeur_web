import type { ElementImage } from '../../../image/domain/entities/ElementImage'

// How the user judged their answer to a flashcard, same values as Flashcard.kt.
// HINT is a right answer found after looking at the hint.
export const FLASHCARD_RESULTS = ['WRONG', 'ALMOST', 'HINT', 'RIGHT'] as const
export type FlashcardResult = (typeof FLASHCARD_RESULTS)[number]

// One revision of a flashcard: the result and its time (epoch milliseconds)
export interface FlashcardReview {
  readonly result: FlashcardResult
  readonly reviewedAt: number
}

// Last result of a flashcard, or NEW when it was never reviewed. The exercise
// keeps the flashcards by this status.
export const FLASHCARD_STATUSES = ['NEW', 'WRONG', 'ALMOST', 'HINT', 'RIGHT'] as const
export type FlashcardStatus = (typeof FLASHCARD_STATUSES)[number]

// A question on one side, its answer on the other. reviews is the history of
// the user, oldest first. Like a definition, isPublic is the choice made on
// the flashcard and isShared tells whether it is really in the library.
// createdAt is the creation time in epoch milliseconds, 0 for the flashcards
// created before it was recorded. images go with the question. hint and
// answerTemplate are the optional texts of the advanced edition, empty when
// not written (see FlashcardExtras).
export interface Flashcard extends FlashcardExtras {
  readonly id: string
  readonly chapterId: string
  readonly question: string
  readonly answer: string
  readonly reviews: readonly FlashcardReview[]
  readonly isPublic: boolean
  readonly isShared: boolean
  // Id of the library item it was copied from; empty when the user created it
  readonly sourceId: string
  readonly createdAt: number
  readonly images: readonly ElementImage[]
}

// The optional texts of a flashcard: a clue the user can look at while
// training, and the generic part of the answer they can add to their own
export interface FlashcardExtras {
  readonly hint: string
  readonly answerTemplate: string
}

export const NO_EXTRAS: FlashcardExtras = { hint: '', answerTemplate: '' }

// Number of results on the history arrow
export const HISTORY_SIZE = 4

export const lastReviewedAt = (flashcard: Flashcard): number | undefined =>
  flashcard.reviews.at(-1)?.reviewedAt

export const statusOf = (flashcard: Flashcard): FlashcardStatus =>
  flashcard.reviews.at(-1)?.result ?? 'NEW'

// The last results shown by the history arrow, oldest first
export const recentResults = (flashcard: Flashcard): FlashcardResult[] =>
  flashcard.reviews.slice(-HISTORY_SIZE).map((review) => review.result)
