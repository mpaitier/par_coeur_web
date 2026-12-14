import type { FollowedUser } from '../entities/FollowedUser'
import type { FollowRepository } from '../repositories/FollowRepository'

const collator = new Intl.Collator('fr', { sensitivity: 'base' })

// Sorted by username, as the library lists them. Same as FollowUseCases.kt.
export class ObserveFollowedUsersUseCase {
  readonly #repository: FollowRepository

  constructor(repository: FollowRepository) {
    this.#repository = repository
  }

  execute(userId: string, listener: (users: readonly FollowedUser[]) => void): () => void {
    return this.#repository.observeFollowedUsers(userId, (users) =>
      listener([...users].sort((a, b) => collator.compare(a.username, b.username))),
    )
  }
}

// false when the user to follow is unknown (no user id)
export class FollowUserUseCase {
  readonly #repository: FollowRepository
  readonly #newId: () => string
  readonly #clock: () => number

  constructor(
    repository: FollowRepository,
    newId: () => string = () => crypto.randomUUID(),
    clock: () => number = Date.now,
  ) {
    this.#repository = repository
    this.#newId = newId
    this.#clock = clock
  }

  async execute(userId: string, followedUserId: string, username: string): Promise<boolean> {
    if (followedUserId.trim() === '') return false
    await this.#repository.addFollow(userId, {
      id: this.#newId(),
      userId: followedUserId,
      username,
      followedAt: this.#clock(),
    })
    return true
  }
}

export class UnfollowUserUseCase {
  readonly #repository: FollowRepository

  constructor(repository: FollowRepository) {
    this.#repository = repository
  }

  execute(userId: string, followedUserId: string): Promise<void> {
    return this.#repository.removeFollow(userId, followedUserId)
  }
}

// Called when the page of a followed user is opened: they may have changed
// their username
export class UpdateFollowedUsernameUseCase {
  readonly #repository: FollowRepository

  constructor(repository: FollowRepository) {
    this.#repository = repository
  }

  async execute(userId: string, followedUserId: string, username: string): Promise<void> {
    if (username.trim() !== '') {
      await this.#repository.updateUsername(userId, followedUserId, username)
    }
  }
}
