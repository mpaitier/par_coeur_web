import { markdownToPlainText } from '../../../../core/markdown/markdown'
import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import type { LibraryEntryRepository } from '../../../library/domain/repositories/LibraryEntryRepository'
import type {
  ExerciseOrder,
  ExerciseSeries,
} from '../../../learning/domain/entities/ExerciseSeries'
import { inExerciseOrder } from '../../../learning/domain/usecases/exerciseOrdering'
import type { RandomSource } from '../../../learning/domain/usecases/random'
import {
  NO_EXTRAS,
  statusOf,
  type Flashcard,
  type FlashcardExtras,
  type FlashcardResult,
} from '../entities/Flashcard'
import type { FlashcardFilter } from '../entities/FlashcardFilter'
import type { FlashcardSort } from '../entities/FlashcardSort'
import type { FlashcardRepository } from '../repositories/FlashcardRepository'

const collator = new Intl.Collator('fr')

// The question without its Markdown, to sort and to name a flashcard in a sentence
export const plainQuestion = (flashcard: Flashcard): string =>
  markdownToPlainText(flashcard.question)

const byQuestion = (a: Flashcard, b: Flashcard) =>
  collator.compare(plainQuestion(a), plainQuestion(b))

// Flashcards of a chapter, sorted by question like the definitions by term
export function flashcardsOfChapter(
  flashcards: readonly Flashcard[],
  chapterId: string,
): Flashcard[] {
  return flashcards.filter((it) => it.chapterId === chapterId).sort(byQuestion)
}

const RESULT_RANK = { WRONG: 0, ALMOST: 1, HINT: 2, RIGHT: 3 } as const

// Orders the flashcards of a chapter, like SortFlashcardsUseCase.kt. Ties are
// broken by question, A to Z, so the result is stable (flashcards created
// before the creation time was recorded all have 0). The Markdown of the
// question does not count.
export function sortFlashcards(flashcards: readonly Flashcard[], sort: FlashcardSort): Flashcard[] {
  const direction = sort.ascending ? 1 : -1
  switch (sort.order) {
    case 'QUESTION':
      return [...flashcards].sort((a, b) => direction * byQuestion(a, b))
    case 'CREATION':
      return [...flashcards].sort(
        (a, b) => direction * (a.createdAt - b.createdAt) || byQuestion(a, b),
      )
    case 'LAST_RESULT': {
      const rank = (flashcard: Flashcard): number => {
        const status = statusOf(flashcard)
        return status === 'NEW' ? 0 : RESULT_RANK[status]
      }
      const reviewed = flashcards.filter((it) => statusOf(it) !== 'NEW')
      const neverReviewed = flashcards.filter((it) => statusOf(it) === 'NEW')
      return [
        ...reviewed.sort((a, b) => direction * (rank(a) - rank(b)) || byQuestion(a, b)),
        ...neverReviewed.sort(byQuestion),
      ]
    }
  }
}

const usesMarkdown = (text: string): boolean => markdownToPlainText(text).trim() !== text.trim()

// A flashcard opens in the advanced edition when it uses what the simple one
// does not show: a hint, an answer template or Markdown
export const usesAdvancedEdition = (
  texts: FlashcardExtras & { readonly question: string; readonly answer: string },
): boolean =>
  texts.hint.trim() !== '' ||
  texts.answerTemplate.trim() !== '' ||
  usesMarkdown(texts.question) ||
  usesMarkdown(texts.answer)

// Place of a flashcard among those of its chapter, in the order chosen for
// the chapter list: the ones before and after it (null at the ends), its
// position from 1 and how many there are. Same as GetFlashcardNeighborsUseCase.kt.
export interface FlashcardNeighbors {
  readonly previousId: string | null
  readonly nextId: string | null
  readonly position: number
  readonly total: number
}

export function flashcardNeighbors(
  flashcards: readonly Flashcard[],
  flashcardId: string,
  sort: FlashcardSort,
): FlashcardNeighbors | null {
  const flashcard = flashcards.find((it) => it.id === flashcardId)
  if (!flashcard) return null
  const siblings = sortFlashcards(flashcardsOfChapter(flashcards, flashcard.chapterId), sort)
  const index = siblings.findIndex((it) => it.id === flashcardId)
  return {
    previousId: siblings[index - 1]?.id ?? null,
    nextId: siblings[index + 1]?.id ?? null,
    position: index + 1,
    total: siblings.length,
  }
}

// An answer is right on its own only when it is exactly the expected text.
// Spaces and line breaks around it do not count, nor does the Markdown of the
// expected answer: it is compared without its formatting. Anything else is
// judged by the user: a typo can still mean the answer was known.
export const isExactAnswer = (expected: string, given: string): boolean =>
  markdownToPlainText(given).trim() === markdownToPlainText(expected).trim()

// A new flashcard is public by default: in the library right away when its
// chapter is. null when the question or the answer is blank. clock gives the
// creation time, used to sort by the most recently added. images are already
// stored (see PrepareImagesUseCase) and go with the question. The optional
// texts are trimmed; blank ones are saved empty.
export class AddFlashcardUseCase {
  readonly #repository: FlashcardRepository
  readonly #chapterRepository: ChapterRepository
  readonly #newId: () => string
  readonly #clock: () => number

  constructor(
    repository: FlashcardRepository,
    chapterRepository: ChapterRepository,
    newId: () => string = () => crypto.randomUUID(),
    clock: () => number = Date.now,
  ) {
    this.#repository = repository
    this.#chapterRepository = chapterRepository
    this.#newId = newId
    this.#clock = clock
  }

  async execute(
    userId: string,
    chapterId: string,
    question: string,
    answer: string,
    sourceId = '',
    images: readonly ElementImage[] = [],
    extras: FlashcardExtras = NO_EXTRAS,
  ): Promise<Flashcard | null> {
    const trimmedQuestion = question.trim()
    const trimmedAnswer = answer.trim()
    if (trimmedQuestion === '' || trimmedAnswer === '') return null
    const chapters = await this.#chapterRepository.getChapters(userId)
    const flashcard: Flashcard = {
      id: this.#newId(),
      chapterId,
      question: trimmedQuestion,
      answer: trimmedAnswer,
      reviews: [],
      isPublic: true,
      isShared: chapters.find((it) => it.id === chapterId)?.isShared === true,
      sourceId,
      createdAt: this.#clock(),
      images,
      ...trimmedExtras(extras),
    }
    await this.#repository.addFlashcard(userId, flashcard)
    return flashcard
  }
}

const trimmedExtras = (extras: FlashcardExtras): FlashcardExtras => ({
  hint: extras.hint.trim(),
  answerTemplate: extras.answerTemplate.trim(),
})

// Changes the question and the answer; the history is kept. images (already
// stored) replaces the images and extras the optional texts (trimmed, blank
// ones saved empty); undefined keeps them. false when the question or the
// answer is blank.
export class UpdateFlashcardUseCase {
  readonly #repository: FlashcardRepository

  constructor(repository: FlashcardRepository) {
    this.#repository = repository
  }

  async execute(
    userId: string,
    id: string,
    question: string,
    answer: string,
    images?: readonly ElementImage[],
    extras?: FlashcardExtras,
  ): Promise<boolean> {
    const trimmedQuestion = question.trim()
    const trimmedAnswer = answer.trim()
    if (trimmedQuestion === '' || trimmedAnswer === '') return false
    await this.#repository.updateFlashcard(
      userId,
      id,
      trimmedQuestion,
      trimmedAnswer,
      images,
      extras && trimmedExtras(extras),
    )
    return true
  }
}

// Deletes a flashcard with its history, and its library entry at once
export class DeleteFlashcardUseCase {
  readonly #repository: FlashcardRepository
  readonly #libraryEntryRepository: LibraryEntryRepository

  constructor(repository: FlashcardRepository, libraryEntryRepository: LibraryEntryRepository) {
    this.#repository = repository
    this.#libraryEntryRepository = libraryEntryRepository
  }

  async execute(userId: string, id: string): Promise<void> {
    await this.#libraryEntryRepository.deleteEntriesOf(userId, new Set([id]))
    await this.#repository.deleteFlashcards(userId, new Set([id]))
  }
}

// Saves the result of one flashcard as soon as the user judged it, so a
// series stopped halfway keeps what was done
export class ReviewFlashcardUseCase {
  readonly #repository: FlashcardRepository
  readonly #clock: () => number

  constructor(repository: FlashcardRepository, clock: () => number = Date.now) {
    this.#repository = repository
    this.#clock = clock
  }

  execute(userId: string, flashcardId: string, result: FlashcardResult): Promise<void> {
    return this.#repository.recordReview(userId, flashcardId, result, this.#clock())
  }
}

// Changes the verdict of a flashcard already judged in the round, when the user
// goes back to it: its last review is corrected, not followed by another one
export class CorrectReviewUseCase {
  readonly #repository: FlashcardRepository

  constructor(repository: FlashcardRepository) {
    this.#repository = repository
  }

  execute(userId: string, flashcardId: string, result: FlashcardResult): Promise<void> {
    return this.#repository.correctLastReview(userId, flashcardId, result)
  }
}

// Draws the flashcards of a series among those the filter keeps: one at
// random, or all of them in a random, creation or alphabetical order. Same as
// PickFlashcardsUseCase.kt.
export class PickFlashcardsUseCase {
  readonly #random: RandomSource

  constructor(random: RandomSource = Math.random) {
    this.#random = random
  }

  pick(
    flashcards: readonly Flashcard[],
    filter: FlashcardFilter,
    series: ExerciseSeries,
  ): string[] {
    return series.kind === 'ONE'
      ? this.one(flashcards, filter)
      : this.all(flashcards, filter, series.order)
  }

  one(flashcards: readonly Flashcard[], filter: FlashcardFilter): string[] {
    const kept = this.#kept(flashcards, filter)
    const picked = kept[Math.floor(this.#random() * kept.length)]
    return picked ? [picked.id] : []
  }

  all(
    flashcards: readonly Flashcard[],
    filter: FlashcardFilter,
    order: ExerciseOrder = 'RANDOM',
  ): string[] {
    return inExerciseOrder(
      this.#kept(flashcards, filter),
      order,
      this.#random,
      (it) => it.createdAt,
      plainQuestion,
    ).map((it) => it.id)
  }

  count(flashcards: readonly Flashcard[], filter: FlashcardFilter): number {
    return this.#kept(flashcards, filter).length
  }

  #kept(flashcards: readonly Flashcard[], filter: FlashcardFilter): Flashcard[] {
    return flashcards.filter(
      (it) =>
        filter.statuses.has(statusOf(it)) &&
        (filter.chapterIds === null || filter.chapterIds.has(it.chapterId)),
    )
  }
}
