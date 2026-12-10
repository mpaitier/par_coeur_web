import { failure, success } from '../../../../core/utils/result'
import { AuthException } from '../../domain/entities/AuthError'
import type { Reauthentication } from '../../domain/entities/Reauthentication'
import type { User } from '../../domain/entities/User'
import type { AuthRepository, AuthResult } from '../../domain/repositories/AuthRepository'
import type { AuthDataSource } from '../datasources/AuthDataSource'
import { toUser } from '../mappers/userMapper'

export class AuthRepositoryImpl implements AuthRepository {
  readonly #dataSource: AuthDataSource

  constructor(dataSource: AuthDataSource) {
    this.#dataSource = dataSource
  }

  observeCurrentUser(listener: (user: User | null) => void): () => void {
    return this.#dataSource.observeCurrentUser((model) => listener(model ? toUser(model) : null))
  }

  signInWithEmail(email: string, password: string): Promise<AuthResult<User>> {
    return attempt(async () => toUser(await this.#dataSource.signInWithEmail(email, password)))
  }

  signUpWithEmail(email: string, password: string): Promise<AuthResult<User>> {
    return attempt(async () => toUser(await this.#dataSource.signUpWithEmail(email, password)))
  }

  signInWithGoogle(): Promise<AuthResult<User>> {
    return attempt(async () => toUser(await this.#dataSource.signInWithGoogle()))
  }

  sendPasswordReset(email: string): Promise<AuthResult<void>> {
    return attempt(() => this.#dataSource.sendPasswordReset(email))
  }

  signOut(): Promise<void> {
    return this.#dataSource.signOut()
  }

  refreshUser(): Promise<AuthResult<void>> {
    return attempt(() => this.#dataSource.refreshUser())
  }

  sendEmailVerification(): Promise<AuthResult<void>> {
    return attempt(() => this.#dataSource.sendEmailVerification())
  }

  linkPassword(password: string): Promise<AuthResult<void>> {
    return attempt(() => this.#dataSource.linkPassword(password))
  }

  reauthenticate(reauthentication: Reauthentication): Promise<AuthResult<void>> {
    return attempt(() => this.#dataSource.reauthenticate(reauthentication))
  }

  deleteAccount(): Promise<AuthResult<void>> {
    return attempt(() => this.#dataSource.deleteAccount())
  }
}

// Known errors become failures; anything else is a bug and keeps going up
async function attempt<T>(block: () => Promise<T>): Promise<AuthResult<T>> {
  try {
    return success(await block())
  } catch (error) {
    if (error instanceof AuthException) return failure(error.error)
    throw error
  }
}
