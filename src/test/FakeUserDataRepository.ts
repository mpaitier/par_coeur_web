import type { ListStore } from '../core/storage/ListStore'
import { failure, success } from '../core/utils/result'
import type { UserDataRepository } from '../features/account/domain/repositories/UserDataRepository'
import type { AuthError } from '../features/auth/domain/entities/AuthError'
import type { AuthResult } from '../features/auth/domain/repositories/AuthRepository'

// Empties the memory stores of the user, unless nextError is set
export class FakeUserDataRepository implements UserDataRepository {
  readonly #stores: readonly ListStore<unknown>[]
  nextError: AuthError | null = null
  readonly calls: string[] = []

  constructor(stores: readonly ListStore<unknown>[]) {
    this.#stores = stores
  }

  async deleteAllData(userId: string): Promise<AuthResult<void>> {
    this.calls.push(`deleteAllData:${userId}`)
    const error = this.nextError
    this.nextError = null
    if (error) return failure(error)
    await Promise.all(this.#stores.map((store) => store.update(userId, () => [])))
    return success(undefined)
  }
}
