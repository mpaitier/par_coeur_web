import { failure, type Result } from '../../../../core/utils/result'
import type { UsernameError } from '../entities/UsernameError'
import type { ProfileRepository } from '../repositories/ProfileRepository'
import { validateUsername } from './usernameRules'

// Reserves a username for the signed-in user and frees their previous one
export class ClaimUsernameUseCase {
  readonly #repository: ProfileRepository

  constructor(repository: ProfileRepository) {
    this.#repository = repository
  }

  execute(userId: string, username: string): Promise<Result<void, UsernameError>> {
    const trimmed = username.trim()
    const error = validateUsername(trimmed)
    if (error) return Promise.resolve(failure(error))
    return this.#repository.claimUsername(userId, trimmed)
  }
}
