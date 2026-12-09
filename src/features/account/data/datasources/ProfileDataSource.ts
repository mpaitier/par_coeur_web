import type { ProfileModel } from '../models/ProfileModel'

export interface ProfileDataSource {
  // null when there is no profile yet
  observeProfile(userId: string, listener: (profile: ProfileModel | null) => void): () => void

  // Whether the user still has to choose a username; null while unknown
  observeNeedsSetup(userId: string, listener: (needsSetup: boolean | null) => void): () => void

  // Writes the school and the promo, never the username
  save(userId: string, fields: { school: string; promo: string }): void

  // true once the username is reserved for the user, false when another
  // user has it. Throws when the server cannot be reached.
  claimUsername(userId: string, username: string): Promise<boolean>
}
