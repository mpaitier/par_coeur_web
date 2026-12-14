import type { DocumentData } from 'firebase/firestore'
import { intField, textField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import type { FollowedUser } from '../../domain/entities/FollowedUser'

// Collection "follows": one document per followed user, private to the user
// who follows them. Same fields as FollowModel.kt; null without the id of the
// followed user.
export const followMapping: FirestoreMapping<FollowedUser> = {
  idOf: (followed) => followed.id,
  read: (id: string, data: DocumentData): FollowedUser | null => {
    const userId = textField(data.userId)
    if (userId === '') return null
    return {
      id,
      userId,
      username: textField(data.username),
      followedAt: intField(data.followedAt),
    }
  },
  write: (followed) => ({
    id: followed.id,
    userId: followed.userId,
    username: followed.username,
    followedAt: followed.followedAt,
  }),
}
