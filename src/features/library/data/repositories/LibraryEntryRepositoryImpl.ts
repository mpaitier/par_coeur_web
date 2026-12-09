import type { ListStore } from '../../../../core/storage/ListStore'
import type { LibraryEntryRepository } from '../../domain/repositories/LibraryEntryRepository'
import type { LibraryEntryRef } from '../models/LibraryEntryModel'

export class LibraryEntryRepositoryImpl implements LibraryEntryRepository {
  readonly #store: ListStore<LibraryEntryRef>

  constructor(store: ListStore<LibraryEntryRef>) {
    this.#store = store
  }

  deleteEntriesOf(userId: string, itemIds: ReadonlySet<string>): Promise<void> {
    if (itemIds.size === 0) return Promise.resolve()
    return this.#store.update(userId, (entries) => entries.filter((it) => !itemIds.has(it.itemId)))
  }
}
