import {
  doc,
  onSnapshot,
  query,
  where,
  writeBatch,
  type CollectionReference,
  type DocumentData,
  type WriteBatch,
} from 'firebase/firestore'
import { chunked } from '../utils/chunked'
import type { ListStore } from '../storage/ListStore'

// Below the 500 writes Firestore accepts in one batch
export const MAX_BATCH_WRITES = 450

// Field added to every document: the rules only let its owner read and write it
export const OWNER_ID_FIELD = 'ownerId'

// How the items of one collection are read from and written to Firestore.
// read returns null for a document that cannot be read (corrupted data).
export interface FirestoreMapping<T> {
  readonly idOf: (item: T) => string
  readonly read: (id: string, data: DocumentData) => T | null
  readonly write: (item: T) => DocumentData
}

interface Entry<T> {
  readonly item: T
  // The whole document as received: the fields this site does not know yet
  // (added by a newer version of the Android app) are written back unchanged
  readonly raw: DocumentData
}

// The documents of one user in one collection, like FirestoreListStore.kt on
// Android: same documents, same ownerId field, same batched writes of what
// changed only.
//
// Difference: the Android app writes whole documents. Here, each document is
// written as received with the known fields replaced, so the site never
// erases a field it does not know.
//
// The listener starts with the first observe of a user and keeps running,
// like on Android, so the writes always know the current documents.
export class FirestoreListStore<T> implements ListStore<T> {
  readonly #collection: CollectionReference
  readonly #mapping: FirestoreMapping<T>
  #userId: string | null = null
  #entries: Entry<T>[] = []
  #loaded = false
  #stopListening: (() => void) | null = null
  readonly #listeners = new Set<(items: readonly T[]) => void>()
  #waiting: (() => void)[] = []

  constructor(collection: CollectionReference, mapping: FirestoreMapping<T>) {
    this.#collection = collection
    this.#mapping = mapping
  }

  observe(userId: string, listener: (items: readonly T[]) => void): () => void {
    this.#start(userId)
    this.#listeners.add(listener)
    if (this.#loaded) listener(this.#items())
    return () => this.#listeners.delete(listener)
  }

  async getAll(userId: string): Promise<readonly T[]> {
    await this.#whenLoaded(userId)
    return this.#items()
  }

  async update(userId: string, transform: (items: readonly T[]) => readonly T[]): Promise<void> {
    await this.#whenLoaded(userId)
    const { idOf, write } = this.#mapping
    const before = new Map(this.#entries.map((entry) => [idOf(entry.item), entry]))
    const after = transform(this.#items())
    const afterIds = new Set(after.map(idOf))

    const writes: ((batch: WriteBatch) => void)[] = []
    const entries = after.map((item): Entry<T> => {
      const previous = before.get(idOf(item))
      const fields = write(item)
      const raw = { ...previous?.raw, ...fields, [OWNER_ID_FIELD]: userId }
      if (!previous || !sameFields(write(previous.item), fields)) {
        writes.push((batch) => batch.set(doc(this.#collection, idOf(item)), raw))
      }
      return { item, raw }
    })
    for (const id of before.keys()) {
      if (!afterIds.has(id)) writes.push((batch) => batch.delete(doc(this.#collection, id)))
    }
    if (writes.length === 0) return

    // Shown right away; the listener confirms it a moment later
    this.#entries = entries
    this.#notify()
    // Firestore takes 500 writes per batch: an import of hundreds of
    // definitions goes in several batches
    for (const part of chunked(writes, MAX_BATCH_WRITES)) {
      const batch = writeBatch(this.#collection.firestore)
      for (const add of part) add(batch)
      batch
        .commit()
        .catch((error: unknown) =>
          console.error(`Writing to ${this.#collection.path} failed`, error),
        )
    }
  }

  // A new user stops the listener of the previous one
  #start(userId: string) {
    if (this.#userId === userId) return
    this.#stopListening?.()
    this.#userId = userId
    this.#entries = []
    this.#loaded = false
    this.#stopListening = onSnapshot(
      query(this.#collection, where(OWNER_ID_FIELD, '==', userId)),
      (snapshot) => {
        this.#entries = snapshot.docs.flatMap((document) => {
          const raw = document.data()
          const item = this.#mapping.read(document.id, raw)
          return item === null ? [] : [{ item, raw }]
        })
        this.#loaded = true
        this.#waiting.forEach((resolve) => resolve())
        this.#waiting = []
        this.#notify()
      },
      // Refused reads, during a sign out for example: keep the last list
      (error) => console.error(`Listening to ${this.#collection.path} failed`, error),
    )
  }

  #whenLoaded(userId: string): Promise<void> {
    this.#start(userId)
    if (this.#loaded) return Promise.resolve()
    return new Promise((resolve) => this.#waiting.push(resolve))
  }

  #items(): T[] {
    return this.#entries.map((entry) => entry.item)
  }

  #notify() {
    const items = this.#items()
    for (const listener of this.#listeners) listener(items)
  }
}

function sameFields(a: DocumentData, b: DocumentData): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}
