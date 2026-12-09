import type { Result } from '../../../../core/utils/result'
import type { AuthError } from '../entities/AuthError'
import type { User } from '../entities/User'

export type AuthResult<T> = Result<T, AuthError>

export interface AuthRepository {
  // Called right away with the current user (null when signed out), then on
  // every sign in and sign out. Returns the function that stops listening.
  observeCurrentUser(listener: (user: User | null) => void): () => void

  signInWithEmail(email: string, password: string): Promise<AuthResult<User>>

  // Also sends the verification email
  signUpWithEmail(email: string, password: string): Promise<AuthResult<User>>

  signInWithGoogle(): Promise<AuthResult<User>>

  sendPasswordReset(email: string): Promise<AuthResult<void>>

  signOut(): Promise<void>
}
