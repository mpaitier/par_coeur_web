import type { LibraryEntry } from '../entities/LibraryEntry'

// The library entries of the signed-in user
export interface LibraryEntryRepository {
  observeEntries(userId: string, listener: (entries: readonly LibraryEntry[]) => void): () => void

  // Only the entries that changed are written
  replaceEntries(userId: string, entries: readonly LibraryEntry[]): Promise<void>

  // Takes deleted items out of the library at once, instead of waiting for
  // the next library sync
  deleteEntriesOf(userId: string, itemIds: ReadonlySet<string>): Promise<void>
}
