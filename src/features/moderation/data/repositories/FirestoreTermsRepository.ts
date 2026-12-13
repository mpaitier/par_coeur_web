import { doc, onSnapshot, setDoc, type CollectionReference } from 'firebase/firestore'
import type { TermsRepository } from '../../domain/repositories/TermsRepository'

const TERMS_VERSION_FIELD = 'termsVersion'
const TERMS_ACCEPTED_AT_FIELD = 'termsAcceptedAt'

// The accepted version is a field of the profile document users/{userId},
// next to the username, like FirestoreTermsDataSource.kt. The profile saves
// never write it: they merge only their own fields.
export class FirestoreTermsRepository implements TermsRepository {
  readonly #users: CollectionReference
  readonly #clock: () => number

  constructor(users: CollectionReference, clock: () => number = Date.now) {
    this.#users = users
    this.#clock = clock
  }

  // Same reading as the profile step: only the server can tell that the
  // document does not exist, the cache of a new browser is empty too
  observeAcceptedVersion(userId: string, listener: (version: number | null) => void): () => void {
    return onSnapshot(
      doc(this.#users, userId),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.exists()) {
          const version: unknown = snapshot.get(TERMS_VERSION_FIELD)
          listener(typeof version === 'number' ? version : 0)
        } else {
          listener(snapshot.metadata.fromCache ? null : 0)
        }
      },
      (error) => console.error('Listening to the terms acceptance failed', error),
    )
  }

  // Not awaited, like every write: offline, it waits in the Firestore cache
  // and the listener above already sees it
  accept(userId: string, version: number): void {
    setDoc(
      doc(this.#users, userId),
      { [TERMS_VERSION_FIELD]: version, [TERMS_ACCEPTED_AT_FIELD]: this.#clock() },
      { merge: true },
    ).catch((error: unknown) => console.error('Saving the terms acceptance failed', error))
  }
}
