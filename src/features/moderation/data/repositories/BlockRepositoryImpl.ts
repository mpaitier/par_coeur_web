import type { ListStore } from '../../../../core/storage/ListStore'
import type { BlockedUser } from '../../domain/entities/BlockedUser'
import type { BlockRepository } from '../../domain/repositories/BlockRepository'

// Reads and writes go through a ListStore: Firestore on the site, memory in
// the tests
export class BlockRepositoryImpl implements BlockRepository {
  readonly #store: ListStore<BlockedUser>

  constructor(store: ListStore<BlockedUser>) {
    this.#store = store
  }

  observeBlockedUsers(userId: string, listener: (users: readonly BlockedUser[]) => void) {
    return this.#store.observe(userId, listener)
  }

  addBlock(userId: string, blocked: BlockedUser): Promise<void> {
    return this.#store.update(userId, (users) =>
      users.some((it) => it.userId === blocked.userId) ? users : [...users, blocked],
    )
  }

  removeBlock(userId: string, blockedUserId: string): Promise<void> {
    return this.#store.update(userId, (users) => users.filter((it) => it.userId !== blockedUserId))
  }
}
