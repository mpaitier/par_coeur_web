import type { ListStore } from '../../../../core/storage/ListStore'
import type { LibraryEntry } from '../../domain/entities/LibraryEntry'
import type { LibraryEntryRepository } from '../../domain/repositories/LibraryEntryRepository'

export class LibraryEntryRepositoryImpl implements LibraryEntryRepository {
  readonly #store: ListStore<LibraryEntry>

  constructor(store: ListStore<LibraryEntry>) {
    this.#store = store
  }

  observeEntries(userId: string, listener: (entries: readonly LibraryEntry[]) => void) {
    return this.#store.observe(userId, listener)
  }

  replaceEntries(userId: string, entries: readonly LibraryEntry[]): Promise<void> {
    return this.#store.update(userId, () => entries)
  }

  deleteEntriesOf(userId: string, itemIds: ReadonlySet<string>): Promise<void> {
    if (itemIds.size === 0) return Promise.resolve()
    return this.#store.update(userId, (entries) => entries.filter((it) => !itemIds.has(it.itemId)))
  }
}
