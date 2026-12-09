// The items of the signed-in user in one collection, like ListStore.kt on
// Android: Firestore in the app, memory in the tests
export interface ListStore<T> {
  // Called with the items once they are loaded (from the cache or the
  // server), then on every change. Returns the function that stops listening.
  observe(userId: string, listener: (items: readonly T[]) => void): () => void

  // The items once loaded
  getAll(userId: string): Promise<readonly T[]>

  // Applies the change at once for the listeners. The write itself is not
  // awaited: offline, it waits in the cache until the network comes back.
  update(userId: string, transform: (items: readonly T[]) => readonly T[]): Promise<void>
}
