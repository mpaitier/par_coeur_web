// An author the user does not want to see in the library any more, like
// BlockedUser.kt. userId is the one of the author; username is the one shown
// when they were blocked, to list them in the settings.
export interface BlockedUser {
  readonly id: string
  readonly userId: string
  readonly username: string
  readonly blockedAt: number
}
