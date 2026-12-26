import type { ImageUsageRepository } from '../features/image/domain/repositories/ImageUsageRepository'

// Images sent this week kept in memory, the same count for every user
export class FakeImageUsageRepository implements ImageUsageRepository {
  readonly #listeners = new Set<(count: number) => void>()
  sent: number

  constructor(sent = 0) {
    this.sent = sent
  }

  observeSentThisWeek(_userId: string, listener: (count: number) => void): () => void {
    this.#listeners.add(listener)
    listener(this.sent)
    return () => this.#listeners.delete(listener)
  }

  getSentThisWeek(): Promise<number> {
    return Promise.resolve(this.sent)
  }

  recordSent(_userId: string, count: number): Promise<void> {
    this.sent += count
    for (const listener of this.#listeners) listener(this.sent)
    return Promise.resolve()
  }
}
