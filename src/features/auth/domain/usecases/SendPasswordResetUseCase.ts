import { failure } from '../../../../core/utils/result'
import type { AuthRepository, AuthResult } from '../repositories/AuthRepository'
import { isEmailFormatValid } from './authValidation'

export class SendPasswordResetUseCase {
  readonly #repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.#repository = repository
  }

  execute(email: string): Promise<AuthResult<void>> {
    const trimmedEmail = email.trim()
    if (!isEmailFormatValid(trimmedEmail)) return Promise.resolve(failure('INVALID_EMAIL'))
    return this.#repository.sendPasswordReset(trimmedEmail)
  }
}
