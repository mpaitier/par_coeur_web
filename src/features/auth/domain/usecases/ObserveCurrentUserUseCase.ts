import type { User } from '../entities/User'
import type { AuthRepository } from '../repositories/AuthRepository'

export class ObserveCurrentUserUseCase {
  readonly #repository: AuthRepository

  constructor(repository: AuthRepository) {
    this.#repository = repository
  }

  execute(listener: (user: User | null) => void): () => void {
    return this.#repository.observeCurrentUser(listener)
  }
}
