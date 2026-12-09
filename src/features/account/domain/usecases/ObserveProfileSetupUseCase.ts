import type { ProfileRepository } from '../repositories/ProfileRepository'

// Whether to show the profile step: true until a username is chosen, also for
// the accounts created before usernames existed. null while it is not known.
export class ObserveProfileSetupUseCase {
  readonly #repository: ProfileRepository

  constructor(repository: ProfileRepository) {
    this.#repository = repository
  }

  execute(userId: string, listener: (needsSetup: boolean | null) => void): () => void {
    let last: boolean | null | undefined
    return this.#repository.observeNeedsSetup(userId, (needsSetup) => {
      if (needsSetup === last) return
      last = needsSetup
      listener(needsSetup)
    })
  }
}
