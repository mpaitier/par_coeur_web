import type { ListStore } from '../../../../core/storage/ListStore'
import type { FollowedUser } from '../../domain/entities/FollowedUser'
import type { FollowRepository } from '../../domain/repositories/FollowRepository'

// Reads and writes go through a ListStore: Firestore on the site, memory in
// the tests
export class FollowRepositoryImpl implements FollowRepository {
  readonly #store: ListStore<FollowedUser>

  constructor(store: ListStore<FollowedUser>) {
    this.#store = store
  }

  observeFollowedUsers(userId: string, listener: (users: readonly FollowedUser[]) => void) {
    return this.#store.observe(userId, listener)
  }

  addFollow(userId: string, followed: FollowedUser): Promise<void> {
    return this.#store.update(userId, (users) =>
      users.some((it) => it.userId === followed.userId) ? users : [...users, followed],
    )
  }

  removeFollow(userId: string, followedUserId: string): Promise<void> {
    return this.#store.update(userId, (users) => users.filter((it) => it.userId !== followedUserId))
  }

  // Only the changed document is written: the store compares the items
  updateUsername(userId: string, followedUserId: string, username: string): Promise<void> {
    return this.#store.update(userId, (users) =>
      users.map((it) => (it.userId === followedUserId ? { ...it, username } : it)),
    )
  }
}
