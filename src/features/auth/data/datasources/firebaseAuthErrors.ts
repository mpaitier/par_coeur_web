import type { AuthError } from '../../domain/entities/AuthError'

// Codes of the Firebase JS SDK (FirebaseError.code), turned into the errors
// of the domain. Same mapping as FirebaseAuthDataSource.kt on Android.
const ERRORS: Partial<Record<string, AuthError>> = {
  // Since email enumeration protection, Firebase answers invalid-credential
  // for both a wrong password and an unknown address
  'auth/invalid-credential': 'INVALID_CREDENTIALS',
  'auth/invalid-login-credentials': 'INVALID_CREDENTIALS',
  'auth/wrong-password': 'INVALID_CREDENTIALS',
  'auth/user-not-found': 'INVALID_CREDENTIALS',
  'auth/user-disabled': 'INVALID_CREDENTIALS',
  'auth/invalid-email': 'INVALID_EMAIL',
  'auth/missing-email': 'INVALID_EMAIL',
  'auth/email-already-in-use': 'EMAIL_ALREADY_USED',
  // The address already has its own password account
  'auth/credential-already-in-use': 'EMAIL_ALREADY_USED',
  'auth/requires-recent-login': 'REQUIRES_RECENT_LOGIN',
  'auth/user-mismatch': 'USER_MISMATCH',
  'auth/weak-password': 'WEAK_PASSWORD',
  'auth/too-many-requests': 'TOO_MANY_REQUESTS',
  'auth/network-request-failed': 'NETWORK',
  // Firestore, while deleting the data
  unavailable: 'NETWORK',
  'auth/popup-closed-by-user': 'CANCELLED',
  'auth/cancelled-popup-request': 'CANCELLED',
  'auth/user-cancelled': 'CANCELLED',
  'auth/popup-blocked': 'POPUP_BLOCKED',
}

export function toAuthError(error: unknown): AuthError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error ? error.code : undefined
  return (typeof code === 'string' && ERRORS[code]) || 'UNKNOWN'
}
