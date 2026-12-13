import { TERMS_VERSION } from '../entities/TermsOfUse'
import type { TermsRepository } from '../repositories/TermsRepository'

// Whether the terms must be accepted before the site: true for a new account,
// and for everyone when the version of the terms goes up. null while unknown.
// Same as ObserveTermsAcceptanceUseCase.kt.
export class ObserveTermsAcceptanceUseCase {
  readonly #repository: TermsRepository

  constructor(repository: TermsRepository) {
    this.#repository = repository
  }

  execute(userId: string, listener: (needsAcceptance: boolean | null) => void): () => void {
    let last: boolean | null | undefined
    return this.#repository.observeAcceptedVersion(userId, (version) => {
      const needsAcceptance = version === null ? null : version < TERMS_VERSION
      if (needsAcceptance === last) return
      last = needsAcceptance
      listener(needsAcceptance)
    })
  }
}

export class AcceptTermsUseCase {
  readonly #repository: TermsRepository

  constructor(repository: TermsRepository) {
    this.#repository = repository
  }

  execute(userId: string): void {
    this.#repository.accept(userId, TERMS_VERSION)
  }
}
