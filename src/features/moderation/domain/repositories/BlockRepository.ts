import type { BlockedUser } from '../entities/BlockedUser'

// Authors blocked by the signed-in user, private to them
export interface BlockRepository {
  // Returns the function that stops listening
  observeBlockedUsers(userId: string, listener: (users: readonly BlockedUser[]) => void): () => void

  // Does nothing when this author is already blocked
  addBlock(userId: string, blocked: BlockedUser): Promise<void>

  removeBlock(userId: string, blockedUserId: string): Promise<void>
}
