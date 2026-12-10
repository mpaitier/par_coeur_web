import { failure, success } from '../core/utils/result'
import type { AuthError } from '../features/auth/domain/entities/AuthError'
import type { Reauthentication } from '../features/auth/domain/entities/Reauthentication'
import type { User } from '../features/auth/domain/entities/User'
import type {
  AuthRepository,
  AuthResult,
} from '../features/auth/domain/repositories/AuthRepository'

export const testUser = (overrides: Partial<User> = {}): User => ({
  id: 'user-1',
  email: 'marie@example.com',
  isEmailVerified: true,
  providers: new Set(['PASSWORD']),
  ...overrides,
})

// In-memory auth for the tests: signs in anyone, unless nextError is set
export class FakeAuthRepository implements AuthRepository {
  #user: User | null
  #listeners = new Set<(user: User | null) => void>()
  nextError: AuthError | null = null
  readonly calls: string[] = []

  constructor(user: User | null = null) {
    this.#user = user
  }

  observeCurrentUser(listener: (user: User | null) => void): () => void {
    this.#listeners.add(listener)
    listener(this.#user)
    return () => this.#listeners.delete(listener)
  }

  signInWithEmail(email: string): Promise<AuthResult<User>> {
    this.calls.push(`signInWithEmail:${email}`)
    return this.#signIn(testUser({ email }))
  }

  signUpWithEmail(email: string): Promise<AuthResult<User>> {
    this.calls.push(`signUpWithEmail:${email}`)
    return this.#signIn(testUser({ email, isEmailVerified: false }))
  }

  signInWithGoogle(): Promise<AuthResult<User>> {
    this.calls.push('signInWithGoogle')
    return this.#signIn(testUser({ providers: new Set(['GOOGLE']) }))
  }

  sendPasswordReset(email: string): Promise<AuthResult<void>> {
    this.calls.push(`sendPasswordReset:${email}`)
    return Promise.resolve(this.#takeError() ?? success(undefined))
  }

  signOut(): Promise<void> {
    this.calls.push('signOut')
    this.#emit(null)
    return Promise.resolve()
  }

  // What refreshUser() will find on the server: the link of the email clicked
  verifyOnServer = false

  refreshUser(): Promise<AuthResult<void>> {
    this.calls.push('refreshUser')
    if (this.verifyOnServer && this.#user) this.#emit({ ...this.#user, isEmailVerified: true })
    return Promise.resolve(success(undefined))
  }

  sendEmailVerification(): Promise<AuthResult<void>> {
    this.calls.push('sendEmailVerification')
    return Promise.resolve(this.#takeError() ?? success(undefined))
  }

  linkPassword(password: string): Promise<AuthResult<void>> {
    this.calls.push(`linkPassword:${password}`)
    const error = this.#takeError()
    if (error) return Promise.resolve(error)
    if (this.#user) {
      this.#emit({ ...this.#user, providers: new Set([...this.#user.providers, 'PASSWORD']) })
    }
    return Promise.resolve(success(undefined))
  }

  reauthenticate(reauthentication: Reauthentication): Promise<AuthResult<void>> {
    this.calls.push(
      reauthentication.kind === 'PASSWORD'
        ? `reauthenticate:${reauthentication.password}`
        : 'reauthenticate:google',
    )
    return Promise.resolve(this.#takeError() ?? success(undefined))
  }

  deleteAccount(): Promise<AuthResult<void>> {
    this.calls.push('deleteAccount')
    this.#emit(null)
    return Promise.resolve(success(undefined))
  }

  #signIn(user: User): Promise<AuthResult<User>> {
    const error = this.#takeError()
    if (error) return Promise.resolve(error)
    this.#emit(user)
    return Promise.resolve(success(user))
  }

  #takeError() {
    const error = this.nextError
    this.nextError = null
    return error ? failure(error) : null
  }

  #emit(user: User | null) {
    this.#user = user
    for (const listener of this.#listeners) listener(user)
  }
}
