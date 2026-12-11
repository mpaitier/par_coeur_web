import {
  doc,
  getDocsFromServer,
  query,
  where,
  writeBatch,
  type CollectionReference,
  type DocumentReference,
  type Firestore,
} from 'firebase/firestore'
import { failure, success } from '../../../../core/utils/result'
import { toAuthError } from '../../../auth/data/datasources/firebaseAuthErrors'
import type { AuthResult } from '../../../auth/domain/repositories/AuthRepository'
import type { UserDataRepository } from '../../domain/repositories/UserDataRepository'

// Firestore allows 500 writes per batch
const BATCH_SIZE = 450

// Deletes every document of a user, like UserDataDataSource.kt. The documents
// are read from the server: offline, this fails right away instead of
// deleting only what the cache knows. deleteImages removes the files of the
// user in Firebase Storage first: once the account is gone, the rules would
// refuse it.
export class FirestoreUserDataRepository implements UserDataRepository {
  readonly #firestore: Firestore
  // Collections whose documents carry an ownerId
  readonly #owned: readonly CollectionReference[]
  // Profiles, one document per user id
  readonly #users: CollectionReference
  readonly #deleteImages: (userId: string) => Promise<void>

  constructor(
    firestore: Firestore,
    owned: readonly CollectionReference[],
    users: CollectionReference,
    deleteImages: (userId: string) => Promise<void> = () => Promise.resolve(),
  ) {
    this.#firestore = firestore
    this.#owned = owned
    this.#users = users
    this.#deleteImages = deleteImages
  }

  async deleteAllData(userId: string): Promise<AuthResult<void>> {
    try {
      await this.#deleteImages(userId)
      const snapshots = await Promise.all(
        this.#owned.map((it) => getDocsFromServer(query(it, where('ownerId', '==', userId)))),
      )
      const documents: DocumentReference[] = [
        ...snapshots.flatMap((snapshot) => snapshot.docs.map((it) => it.ref)),
        doc(this.#users, userId),
      ]
      for (let start = 0; start < documents.length; start += BATCH_SIZE) {
        const batch = writeBatch(this.#firestore)
        for (const document of documents.slice(start, start + BATCH_SIZE)) batch.delete(document)
        await batch.commit()
      }
      return success(undefined)
    } catch (error) {
      return failure(toAuthError(error))
    }
  }
}
