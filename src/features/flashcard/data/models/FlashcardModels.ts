import type { DocumentData } from 'firebase/firestore'
import { booleanField, intField, textField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { VISIBILITY_PUBLIC, visibilityOf } from '../../../../core/firebase/visibility'

// What can be shared of a flashcard (collection "flashcards"), same fields as
// FlashcardTextModel.kt. Only what the deletion needs for now: the
// flashcard feature adds the screens.
export interface FlashcardText {
  readonly id: string
  readonly chapterId: string
  readonly question: string
  readonly answer: string
  readonly isPublic: boolean
  readonly isShared: boolean
  readonly sourceId: string
}

// One review of a flashcard; result is the enum name (WRONG, ALMOST, RIGHT...)
export interface FlashcardReview {
  readonly result: string
  readonly reviewedAt: number
}

// History of the user on one flashcard (collection "flashcardProgress",
// document id = flashcard id), same fields as FlashcardProgressModel.kt
export interface FlashcardProgress {
  readonly flashcardId: string
  readonly reviews: readonly FlashcardReview[]
}

export const flashcardTextMapping: FirestoreMapping<FlashcardText> = {
  idOf: (text) => text.id,
  read: (id: string, data: DocumentData): FlashcardText => ({
    id,
    chapterId: textField(data.chapterId),
    question: textField(data.question),
    answer: textField(data.answer),
    isPublic: booleanField(data.isPublic, true),
    isShared: data.visibility === VISIBILITY_PUBLIC,
    sourceId: textField(data.sourceId),
  }),
  write: (text) => ({
    id: text.id,
    chapterId: text.chapterId,
    question: text.question,
    answer: text.answer,
    isPublic: text.isPublic,
    visibility: visibilityOf(text.isShared),
    sourceId: text.sourceId,
  }),
}

const readReviews = (value: unknown): FlashcardReview[] =>
  Array.isArray(value)
    ? value.flatMap((review: unknown) => {
        if (typeof review !== 'object' || review === null) return []
        const { result, reviewedAt } = review as Record<string, unknown>
        return typeof result === 'string' ? [{ result, reviewedAt: intField(reviewedAt) }] : []
      })
    : []

export const flashcardProgressMapping: FirestoreMapping<FlashcardProgress> = {
  idOf: (progress) => progress.flashcardId,
  read: (id: string, data: DocumentData): FlashcardProgress => ({
    flashcardId: id,
    reviews: readReviews(data.reviews),
  }),
  write: (progress) => ({
    flashcardId: progress.flashcardId,
    reviews: progress.reviews.map((review) => ({ ...review })),
  }),
}
