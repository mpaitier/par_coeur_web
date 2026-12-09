import type { User } from '../entities/User'
import type { AuthRepository, AuthResult } from '../repositories/AuthRepository'

export class SignInWithGoogleUseCase {
  readonly #repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.#repository = repository
  }

  execute(): Promise<AuthResult<User>> {
    return this.#repository.signInWithGoogle()
  }
}
