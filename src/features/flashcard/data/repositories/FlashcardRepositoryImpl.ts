import type { ListStore } from '../../../../core/storage/ListStore'
import type {
  FlashcardRepository,
  FlashcardSummary,
} from '../../domain/repositories/FlashcardRepository'
import type { FlashcardProgress, FlashcardText } from '../models/FlashcardModels'

// Same collections as FlashcardWithProgressDataSource.kt
export class FlashcardRepositoryImpl implements FlashcardRepository {
  readonly #texts: ListStore<FlashcardText>
  readonly #progress: ListStore<FlashcardProgress>

  constructor(texts: ListStore<FlashcardText>, progress: ListStore<FlashcardProgress>) {
    this.#texts = texts
    this.#progress = progress
  }

  async getFlashcards(userId: string): Promise<readonly FlashcardSummary[]> {
    return (await this.#texts.getAll(userId)).map(({ id, chapterId }) => ({ id, chapterId }))
  }

  async deleteFlashcards(userId: string, ids: ReadonlySet<string>): Promise<void> {
    if (ids.size === 0) return
    await this.#texts.update(userId, (texts) => texts.filter((it) => !ids.has(it.id)))
    await this.#progress.update(userId, (progress) =>
      progress.filter((it) => !ids.has(it.flashcardId)),
    )
  }
}
