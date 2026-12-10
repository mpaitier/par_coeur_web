import type { Reauthentication } from '../../domain/entities/Reauthentication'
import type { UserModel } from '../models/UserModel'

// Failures are thrown as AuthException
export interface AuthDataSource {
  observeCurrentUser(listener: (user: UserModel | null) => void): () => void
  signInWithEmail(email: string, password: string): Promise<UserModel>
  signUpWithEmail(email: string, password: string): Promise<UserModel>
  signInWithGoogle(): Promise<UserModel>
  sendPasswordReset(email: string): Promise<void>
  signOut(): Promise<void>
  refreshUser(): Promise<void>
  sendEmailVerification(): Promise<void>
  linkPassword(password: string): Promise<void>
  reauthenticate(reauthentication: Reauthentication): Promise<void>
  deleteAccount(): Promise<void>
}
