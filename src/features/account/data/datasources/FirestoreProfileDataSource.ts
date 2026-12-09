import {
  doc,
  onSnapshot,
  runTransaction,
  setDoc,
  type CollectionReference,
  type Firestore,
} from 'firebase/firestore'
import { readProfileModel, USERNAME_FIELD, type ProfileModel } from '../models/ProfileModel'
import type { ProfileDataSource } from './ProfileDataSource'

const OWNER_ID_FIELD = 'ownerId'

// One document per user, whose id is the user id: users/{userId}.
// Each username is reserved by a document usernames/{username} holding the
// id of its owner, so two users cannot get the same one.
// Same documents and same transaction as FirestoreProfileDataSource.kt.
export class FirestoreProfileDataSource implements ProfileDataSource {
  readonly #firestore: Firestore
  readonly #users: CollectionReference
  readonly #usernames: CollectionReference

  constructor(firestore: Firestore, users: CollectionReference, usernames: CollectionReference) {
    this.#firestore = firestore
    this.#users = users
    this.#usernames = usernames
  }

  observeProfile(userId: string, listener: (profile: ProfileModel | null) => void): () => void {
    return onSnapshot(
      doc(this.#users, userId),
      (snapshot) => {
        const data = snapshot.data()
        listener(data ? readProfileModel(data) : null)
      },
      (error) => console.error('Listening to the profile failed', error),
    )
  }

  // Only the server can tell that the document does not exist: the cache of a
  // new browser is empty too. A document saved in this browser counts at once.
  // includeMetadataChanges: the answer of the server comes even when the data
  // does not change.
  observeNeedsSetup(userId: string, listener: (needsSetup: boolean | null) => void): () => void {
    return onSnapshot(
      doc(this.#users, userId),
      { includeMetadataChanges: true },
      (snapshot) => {
        if (snapshot.exists()) {
          const username: unknown = snapshot.get(USERNAME_FIELD)
          listener(typeof username !== 'string' || username === '')
        } else {
          listener(snapshot.metadata.fromCache ? null : true)
        }
      },
      (error) => console.error('Listening to the profile failed', error),
    )
  }

  // Not awaited, like every write: it waits in the Firestore cache when
  // offline. The username is left out, a merge keeps the one already saved.
  save(userId: string, fields: { school: string; promo: string }): void {
    setDoc(doc(this.#users, userId), fields, { merge: true }).catch((error: unknown) =>
      console.error('Saving the profile failed', error),
    )
  }

  // A transaction needs the server: offline, it fails instead of reserving a
  // username that someone else may have taken in the meantime
  claimUsername(userId: string, username: string): Promise<boolean> {
    const reservation = doc(this.#usernames, username)
    const profile = doc(this.#users, userId)
    return runTransaction(this.#firestore, async (transaction) => {
      const owner: unknown = (await transaction.get(reservation)).get(OWNER_ID_FIELD)
      const previousValue: unknown = (await transaction.get(profile)).get(USERNAME_FIELD)
      const previous = typeof previousValue === 'string' ? previousValue : ''
      if (typeof owner === 'string' && owner !== userId) return false
      if (previous === username) return true
      if (previous !== '') transaction.delete(doc(this.#usernames, previous))
      transaction.set(reservation, { [OWNER_ID_FIELD]: userId })
      transaction.set(profile, { [USERNAME_FIELD]: username }, { merge: true })
      return true
    })
  }
}
