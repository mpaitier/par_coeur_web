import type { ListStore } from './ListStore'

// ListStore kept in memory, for the tests. One list per user.
export class InMemoryListStore<T> implements ListStore<T> {
  readonly #lists = new Map<string, readonly T[]>()
  readonly #listeners = new Set<{ userId: string; listener: (items: readonly T[]) => void }>()

  constructor(initial: Record<string, readonly T[]> = {}) {
    for (const [userId, items] of Object.entries(initial)) this.#lists.set(userId, items)
  }

  observe(userId: string, listener: (items: readonly T[]) => void): () => void {
    const entry = { userId, listener }
    this.#listeners.add(entry)
    listener(this.#get(userId))
    return () => this.#listeners.delete(entry)
  }

  getAll(userId: string): Promise<readonly T[]> {
    return Promise.resolve(this.#get(userId))
  }

  update(userId: string, transform: (items: readonly T[]) => readonly T[]): Promise<void> {
    const items = transform(this.#get(userId))
    this.#lists.set(userId, items)
    for (const entry of this.#listeners) if (entry.userId === userId) entry.listener(items)
    return Promise.resolve()
  }

  #get(userId: string): readonly T[] {
    return this.#lists.get(userId) ?? []
  }
}
