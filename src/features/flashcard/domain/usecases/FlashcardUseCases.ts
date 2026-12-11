import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import type { LibraryEntryRepository } from '../../../library/domain/repositories/LibraryEntryRepository'
import { shuffled, type RandomSource } from '../../../learning/domain/usecases/random'
import { statusOf, type Flashcard, type FlashcardResult } from '../entities/Flashcard'
import type { FlashcardFilter } from '../entities/FlashcardFilter'
import type { FlashcardRepository } from '../repositories/FlashcardRepository'

const collator = new Intl.Collator('fr')

// Flashcards of a chapter, sorted by question like the definitions by term
export function flashcardsOfChapter(
  flashcards: readonly Flashcard[],
  chapterId: string,
): Flashcard[] {
  return flashcards
    .filter((it) => it.chapterId === chapterId)
    .sort((a, b) => collator.compare(a.question, b.question))
}

// An answer is right on its own only when it is exactly the expected text.
// Spaces and line breaks around it do not count. Anything else is judged by
// the user: a typo can still mean the answer was known.
export const isExactAnswer = (expected: string, given: string): boolean =>
  given.trim() === expected.trim()

// A new flashcard is public by default: in the library right away when its
// chapter is. null when the question or the answer is blank. clock gives the
// creation time, used to sort by the most recently added.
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
    }
    await this.#repository.addFlashcard(userId, flashcard)
    return flashcard
  }
}

// Changes the question and the answer; the history is kept. false when one
// of them is blank.
export class UpdateFlashcardUseCase {
  readonly #repository: FlashcardRepository

  constructor(repository: FlashcardRepository) {
    this.#repository = repository
  }

  async execute(userId: string, id: string, question: string, answer: string): Promise<boolean> {
    const trimmedQuestion = question.trim()
    const trimmedAnswer = answer.trim()
    if (trimmedQuestion === '' || trimmedAnswer === '') return false
    await this.#repository.updateFlashcard(userId, id, trimmedQuestion, trimmedAnswer)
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

// Draws the flashcards of a series among those the filter keeps: one at
// random, or all of them in a random order. Same as PickFlashcardsUseCase.kt.
export class PickFlashcardsUseCase {
  readonly #random: RandomSource

  constructor(random: RandomSource = Math.random) {
    this.#random = random
  }

  one(flashcards: readonly Flashcard[], filter: FlashcardFilter): string[] {
    const kept = this.#kept(flashcards, filter)
    const picked = kept[Math.floor(this.#random() * kept.length)]
    return picked ? [picked.id] : []
  }

  all(flashcards: readonly Flashcard[], filter: FlashcardFilter): string[] {
    return shuffled(this.#kept(flashcards, filter), this.#random).map((it) => it.id)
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
