import { failure } from '../../../../core/utils/result'
import type { User } from '../entities/User'
import type { AuthRepository, AuthResult } from '../repositories/AuthRepository'

export class SignInWithEmailUseCase {
  readonly #repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.#repository = repository
  }

  execute(email: string, password: string): Promise<AuthResult<User>> {
    const trimmedEmail = email.trim()
    if (trimmedEmail === '' || password === '') {
      return Promise.resolve(failure('INVALID_CREDENTIALS'))
    }
    return this.#repository.signInWithEmail(trimmedEmail, password)
  }
}
