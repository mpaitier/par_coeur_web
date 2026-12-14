// A user followed to find their page again from the library, like
// FollowedUser.kt. username is the one seen last on their page. Nobody is
// told who follows them.
export interface FollowedUser {
  readonly id: string
  readonly userId: string
  readonly username: string
  readonly followedAt: number
}
