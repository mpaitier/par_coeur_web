import type { FollowedUser } from '../entities/FollowedUser'

// Users followed by the signed-in user, private to them
export interface FollowRepository {
  // Returns the function that stops listening
  observeFollowedUsers(
    userId: string,
    listener: (users: readonly FollowedUser[]) => void,
  ): () => void

  // Does nothing when this user is already followed
  addFollow(userId: string, followed: FollowedUser): Promise<void>

  removeFollow(userId: string, followedUserId: string): Promise<void>

  // Keeps the username of a followed user up to date; nothing when not followed
  updateUsername(userId: string, followedUserId: string, username: string): Promise<void>
}
