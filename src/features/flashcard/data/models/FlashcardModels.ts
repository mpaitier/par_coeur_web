import type { DocumentData } from 'firebase/firestore'
import { booleanField, intField, textField } from '../../../../core/firebase/firestoreFields'
import {
  FLASHCARD_RESULTS,
  type FlashcardResult,
  type FlashcardReview,
} from '../../domain/entities/Flashcard'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { VISIBILITY_PUBLIC, visibilityOf } from '../../../../core/firebase/visibility'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import { imagesField, writeImages } from '../../../image/data/models/imageFields'

// What can be shared of a flashcard (collection "flashcards"), same fields as
// FlashcardTextModel.kt
export interface FlashcardText {
  readonly id: string
  readonly chapterId: string
  readonly question: string
  readonly answer: string
  readonly isPublic: boolean
  readonly isShared: boolean
  readonly sourceId: string
  // Creation time in epoch milliseconds, 0 when it was not recorded
  readonly createdAt: number
  // Shown with the question
  readonly images: readonly ElementImage[]
  // Clue shown on demand while training, and generic part of the answer; empty when not written
  readonly hint: string
  readonly answerTemplate: string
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
    createdAt: intField(data.createdAt),
    images: imagesField(data.images),
    hint: textField(data.hint),
    answerTemplate: textField(data.answerTemplate),
  }),
  write: (text) => ({
    id: text.id,
    chapterId: text.chapterId,
    question: text.question,
    answer: text.answer,
    isPublic: text.isPublic,
    visibility: visibilityOf(text.isShared),
    sourceId: text.sourceId,
    createdAt: text.createdAt,
    images: writeImages(text.images),
    hint: text.hint,
    answerTemplate: text.answerTemplate,
  }),
}

const readReviews = (value: unknown): FlashcardReview[] =>
  Array.isArray(value)
    ? value.flatMap((review: unknown) => {
        if (typeof review !== 'object' || review === null) return []
        const { result, reviewedAt } = review as Record<string, unknown>
        // A result written by a newer version is left out rather than guessed
        const known = FLASHCARD_RESULTS.find((it) => it === result)
        return known ? [{ result: known as FlashcardResult, reviewedAt: intField(reviewedAt) }] : []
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
