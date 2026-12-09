import type { UsernameError } from '../entities/UsernameError'

export const USERNAME_MIN_LENGTH = 3
export const USERNAME_MAX_LENGTH = 20

// The same pattern is checked by the Firestore rules (match /usernames)
const ALLOWED_CHARACTERS = /^[A-Za-z0-9_.-]+$/

// null when the username can be asked to the server. The case is kept:
// "Mathias" and "mathias" are two different usernames.
export function validateUsername(username: string): UsernameError | null {
  if (username.length < USERNAME_MIN_LENGTH) return 'TOO_SHORT'
  if (username.length > USERNAME_MAX_LENGTH) return 'TOO_LONG'
  if (!ALLOWED_CHARACTERS.test(username)) return 'INVALID_CHARACTERS'
  return null
}
