import type { Profile } from '../entities/Profile'
import type { ProfileRepository } from '../repositories/ProfileRepository'

export class ObserveProfileUseCase {
  readonly #repository: ProfileRepository

  constructor(repository: ProfileRepository) {
    this.#repository = repository
  }

  execute(userId: string, listener: (profile: Profile) => void): () => void {
    return this.#repository.observeProfile(userId, listener)
  }
}
