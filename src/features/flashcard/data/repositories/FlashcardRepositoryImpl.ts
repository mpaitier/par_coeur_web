import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import { applyVisibility, type VisibilityChange } from '../../../../core/utils/visibility'
import type { ListStore } from '../../../../core/storage/ListStore'
import type { Flashcard, FlashcardExtras, FlashcardResult } from '../../domain/entities/Flashcard'
import type { FlashcardRepository } from '../../domain/repositories/FlashcardRepository'
import type { FlashcardProgress, FlashcardText } from '../models/FlashcardModels'

function join(
  texts: readonly FlashcardText[],
  progress: readonly FlashcardProgress[],
): Flashcard[] {
  const byId = new Map(progress.map((it) => [it.flashcardId, it]))
  return texts.map((text) => ({ ...text, reviews: byId.get(text.id)?.reviews ?? [] }))
}

// Puts the two collections back together, like FlashcardWithProgressDataSource.kt.
// A history document only exists once the flashcard was reviewed.
export class FlashcardRepositoryImpl implements FlashcardRepository {
  readonly #texts: ListStore<FlashcardText>
  readonly #progress: ListStore<FlashcardProgress>

  constructor(texts: ListStore<FlashcardText>, progress: ListStore<FlashcardProgress>) {
    this.#texts = texts
    this.#progress = progress
  }

  observeFlashcards(
    userId: string,
    listener: (flashcards: readonly Flashcard[]) => void,
  ): () => void {
    let texts: readonly FlashcardText[] | null = null
    let progress: readonly FlashcardProgress[] | null = null
    const emit = () => {
      if (texts !== null && progress !== null) listener(join(texts, progress))
    }
    const stopTexts = this.#texts.observe(userId, (items) => {
      texts = items
      emit()
    })
    const stopProgress = this.#progress.observe(userId, (items) => {
      progress = items
      emit()
    })
    return () => {
      stopTexts()
      stopProgress()
    }
  }

  async getFlashcards(userId: string): Promise<readonly Flashcard[]> {
    const [texts, progress] = await Promise.all([
      this.#texts.getAll(userId),
      this.#progress.getAll(userId),
    ])
    return join(texts, progress)
  }

  addFlashcard(userId: string, flashcard: Flashcard): Promise<void> {
    const { reviews: _reviews, ...text } = flashcard
    return this.#texts.update(userId, (texts) => [...texts, text])
  }

  async addFlashcards(userId: string, flashcards: readonly Flashcard[]): Promise<void> {
    if (flashcards.length === 0) return
    const texts = flashcards.map(({ reviews: _reviews, ...text }) => text)
    const progress = flashcards
      .filter((it) => it.reviews.length > 0)
      .map((it): FlashcardProgress => ({ flashcardId: it.id, reviews: it.reviews }))
    await this.#texts.update(userId, (items) => [...items, ...texts])
    if (progress.length > 0) {
      await this.#progress.update(userId, (items) => [...items, ...progress])
    }
  }

  updateVisibility(userId: string, changes: readonly VisibilityChange[]): Promise<void> {
    if (changes.length === 0) return Promise.resolve()
    return this.#texts.update(userId, (items) => applyVisibility(items, changes))
  }

  updateFlashcard(
    userId: string,
    id: string,
    question: string,
    answer: string,
    images?: readonly ElementImage[],
    extras?: FlashcardExtras,
  ): Promise<void> {
    return this.#texts.update(userId, (texts) =>
      texts.map((text) =>
        text.id === id
          ? { ...text, ...extras, question, answer, images: images ?? text.images }
          : text,
      ),
    )
  }

  recordReview(
    userId: string,
    id: string,
    result: FlashcardResult,
    reviewedAt: number,
  ): Promise<void> {
    return this.#progress.update(userId, (progress) => {
      const current = progress.find((it) => it.flashcardId === id)
      const updated: FlashcardProgress = {
        flashcardId: id,
        reviews: [...(current?.reviews ?? []), { result, reviewedAt }],
      }
      return current
        ? progress.map((it) => (it.flashcardId === id ? updated : it))
        : [...progress, updated]
    })
  }

  correctLastReview(userId: string, id: string, result: FlashcardResult): Promise<void> {
    return this.#progress.update(userId, (progress) =>
      progress.map((it) => {
        const last = it.reviews.at(-1)
        return it.flashcardId === id && last !== undefined
          ? { ...it, reviews: [...it.reviews.slice(0, -1), { ...last, result }] }
          : it
      }),
    )
  }

  async deleteFlashcards(userId: string, ids: ReadonlySet<string>): Promise<void> {
    if (ids.size === 0) return
    await this.#texts.update(userId, (texts) => texts.filter((it) => !ids.has(it.id)))
    await this.#progress.update(userId, (progress) =>
      progress.filter((it) => !ids.has(it.flashcardId)),
    )
  }
}
