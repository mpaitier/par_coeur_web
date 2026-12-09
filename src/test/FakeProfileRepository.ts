import { failure, success, type Result } from '../core/utils/result'
import { EMPTY_PROFILE, type Profile } from '../features/account/domain/entities/Profile'
import type { UsernameError } from '../features/account/domain/entities/UsernameError'
import type { ProfileRepository } from '../features/account/domain/repositories/ProfileRepository'

// In-memory profiles for the tests. A username already in takenUsernames is
// refused; nextError makes the next claim fail.
export class FakeProfileRepository implements ProfileRepository {
  readonly #profiles = new Map<string, Profile>()
  readonly #listeners = new Set<{ userId: string; notify: () => void }>()
  readonly takenUsernames = new Set<string>()
  nextError: UsernameError | null = null
  // Simulates a server that has not answered yet (offline)
  unknownSetup = false
  readonly calls: string[] = []

  setProfile(userId: string, profile: Partial<Profile>) {
    this.#profiles.set(userId, { ...this.#get(userId), ...profile })
    this.#emit(userId)
  }

  observeProfile(userId: string, listener: (profile: Profile) => void): () => void {
    return this.#listen(userId, () => listener(this.#get(userId)))
  }

  observeNeedsSetup(userId: string, listener: (needsSetup: boolean | null) => void): () => void {
    return this.#listen(userId, () =>
      listener(this.unknownSetup ? null : this.#get(userId).username === ''),
    )
  }

  saveProfile(userId: string, profile: Pick<Profile, 'school' | 'promo'>): void {
    this.calls.push(`saveProfile:${profile.school}|${profile.promo}`)
    this.setProfile(userId, profile)
  }

  claimUsername(userId: string, username: string): Promise<Result<void, UsernameError>> {
    this.calls.push(`claimUsername:${username}`)
    const error = this.nextError ?? (this.takenUsernames.has(username) ? 'TAKEN' : null)
    this.nextError = null
    if (error) return Promise.resolve(failure(error))
    this.setProfile(userId, { username })
    return Promise.resolve(success(undefined))
  }

  #get(userId: string): Profile {
    return this.#profiles.get(userId) ?? EMPTY_PROFILE
  }

  #listen(userId: string, notify: () => void): () => void {
    const entry = { userId, notify }
    this.#listeners.add(entry)
    notify()
    return () => this.#listeners.delete(entry)
  }

  #emit(userId: string) {
    for (const entry of this.#listeners) if (entry.userId === userId) entry.notify()
  }
}
