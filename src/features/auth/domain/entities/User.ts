import type { AuthProvider } from './AuthProvider'

// The signed-in user. The id is the one used to store their data.
export interface User {
  readonly id: string
  readonly email: string | null
  readonly isEmailVerified: boolean
  readonly providers: ReadonlySet<AuthProvider>
}

// An account created with Google can add a password later
export const hasPassword = (user: User): boolean => user.providers.has('PASSWORD')
