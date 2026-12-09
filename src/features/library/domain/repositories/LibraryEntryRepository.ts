export interface LibraryEntryRepository {
  // Takes deleted items out of the library at once, instead of waiting for
  // the next library sync
  deleteEntriesOf(userId: string, itemIds: ReadonlySet<string>): Promise<void>
}
