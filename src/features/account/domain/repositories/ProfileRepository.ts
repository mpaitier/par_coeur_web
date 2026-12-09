import type { Result } from '../../../../core/utils/result'
import type { Profile } from '../entities/Profile'
import type { UsernameError } from '../entities/UsernameError'

// Every method takes the id of the signed-in user: on the web, the screens
// get it from the session (useCurrentUser)
export interface ProfileRepository {
  // Empty profile while nothing was saved yet. Returns the function that
  // stops listening.
  observeProfile(userId: string, listener: (profile: Profile) => void): () => void

  // true while the user has no username: the profile step is shown.
  // null while it is not known yet.
  observeNeedsSetup(userId: string, listener: (needsSetup: boolean | null) => void): () => void

  // Saves the school and the promo; the username is only changed by claimUsername
  saveProfile(userId: string, profile: Pick<Profile, 'school' | 'promo'>): void

  // Reserves the username (already validated) and frees the previous one.
  // Fails with TAKEN, NETWORK or UNKNOWN.
  claimUsername(userId: string, username: string): Promise<Result<void, UsernameError>>
}
