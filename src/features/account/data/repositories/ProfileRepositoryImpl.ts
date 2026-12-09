import { failure, success, type Result } from '../../../../core/utils/result'
import { EMPTY_PROFILE, type Profile } from '../../domain/entities/Profile'
import type { UsernameError } from '../../domain/entities/UsernameError'
import type { ProfileRepository } from '../../domain/repositories/ProfileRepository'
import type { ProfileDataSource } from '../datasources/ProfileDataSource'
import { toProfile } from '../mappers/profileMapper'

export class ProfileRepositoryImpl implements ProfileRepository {
  readonly #dataSource: ProfileDataSource

  constructor(dataSource: ProfileDataSource) {
    this.#dataSource = dataSource
  }

  observeProfile(userId: string, listener: (profile: Profile) => void): () => void {
    return this.#dataSource.observeProfile(userId, (model) =>
      listener(model ? toProfile(model) : EMPTY_PROFILE),
    )
  }

  observeNeedsSetup(userId: string, listener: (needsSetup: boolean | null) => void): () => void {
    return this.#dataSource.observeNeedsSetup(userId, listener)
  }

  saveProfile(userId: string, profile: Pick<Profile, 'school' | 'promo'>): void {
    this.#dataSource.save(userId, { school: profile.school, promo: profile.promo })
  }

  async claimUsername(userId: string, username: string): Promise<Result<void, UsernameError>> {
    try {
      const claimed = await this.#dataSource.claimUsername(userId, username)
      return claimed ? success(undefined) : failure('TAKEN')
    } catch (error) {
      return failure(toUsernameError(error))
    }
  }
}

// Firestore refuses a transaction it cannot send with "unavailable"
export function toUsernameError(error: unknown): UsernameError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
  return code === 'unavailable' ? 'NETWORK' : 'UNKNOWN'
}
