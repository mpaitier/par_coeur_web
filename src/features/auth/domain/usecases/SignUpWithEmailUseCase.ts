import { failure } from '../../../../core/utils/result'
import type { User } from '../entities/User'
import type { AuthRepository, AuthResult } from '../repositories/AuthRepository'
import { isEmailFormatValid, MIN_PASSWORD_LENGTH } from './authValidation'

export class SignUpWithEmailUseCase {
  readonly #repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.#repository = repository
  }

  execute(email: string, password: string): Promise<AuthResult<User>> {
    const trimmedEmail = email.trim()
    if (!isEmailFormatValid(trimmedEmail)) return Promise.resolve(failure('INVALID_EMAIL'))
    if (password.length < MIN_PASSWORD_LENGTH) return Promise.resolve(failure('WEAK_PASSWORD'))
    return this.#repository.signUpWithEmail(trimmedEmail, password)
  }
}
