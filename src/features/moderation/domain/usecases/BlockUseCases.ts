import type { FollowRepository } from '../../../library/domain/repositories/FollowRepository'
import type { BlockedUser } from '../entities/BlockedUser'
import type { BlockRepository } from '../repositories/BlockRepository'

const collator = new Intl.Collator('fr', { sensitivity: 'base' })

// Sorted by username, as the settings list them. Same as GetBlockedUsersUseCase.kt.
export class ObserveBlockedUsersUseCase {
  readonly #repository: BlockRepository

  constructor(repository: BlockRepository) {
    this.#repository = repository
  }

  execute(userId: string, listener: (users: readonly BlockedUser[]) => void): () => void {
    return this.#repository.observeBlockedUsers(userId, (users) =>
      listener([...users].sort((a, b) => collator.compare(a.username, b.username))),
    )
  }
}

// false when the author is unknown (no user id). Blocking someone also stops
// following them. Same as BlockAuthorUseCase.kt.
export class BlockAuthorUseCase {
  readonly #repository: BlockRepository
  readonly #followRepository: FollowRepository
  readonly #newId: () => string
  readonly #clock: () => number

  constructor(
    repository: BlockRepository,
    followRepository: FollowRepository,
    newId: () => string = () => crypto.randomUUID(),
    clock: () => number = Date.now,
  ) {
    this.#repository = repository
    this.#followRepository = followRepository
    this.#newId = newId
    this.#clock = clock
  }

  async execute(userId: string, authorId: string, username: string): Promise<boolean> {
    if (authorId.trim() === '') return false
    await this.#repository.addBlock(userId, {
      id: this.#newId(),
      userId: authorId,
      username,
      blockedAt: this.#clock(),
    })
    await this.#followRepository.removeFollow(userId, authorId)
    return true
  }
}

export class UnblockAuthorUseCase {
  readonly #repository: BlockRepository

  constructor(repository: BlockRepository) {
    this.#repository = repository
  }

  execute(userId: string, authorId: string): Promise<void> {
    return this.#repository.removeBlock(userId, authorId)
  }
}
