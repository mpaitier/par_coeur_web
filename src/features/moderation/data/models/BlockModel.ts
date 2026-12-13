import type { DocumentData } from 'firebase/firestore'
import { intField, textField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import type { BlockedUser } from '../../domain/entities/BlockedUser'

// Collection "blocks": one document per blocked author, private to the user
// who blocked them. Same fields as BlockModel.kt; null without the id of the
// author.
export const blockMapping: FirestoreMapping<BlockedUser> = {
  idOf: (blocked) => blocked.id,
  read: (id: string, data: DocumentData): BlockedUser | null => {
    const userId = textField(data.userId)
    if (userId === '') return null
    return {
      id,
      userId,
      username: textField(data.username),
      blockedAt: intField(data.blockedAt),
    }
  },
  write: (blocked) => ({
    id: blocked.id,
    userId: blocked.userId,
    username: blocked.username,
    blockedAt: blocked.blockedAt,
  }),
}
