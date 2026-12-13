import { createContext, useContext } from 'react'
import type { User } from '../../domain/entities/User'

// LOADING lasts the few milliseconds Firebase takes to restore the session.
// needsTermsAcceptance: true until the current terms of use are accepted.
// needsProfileSetup: true until a username is chosen. Both null while unknown.
export type SessionState =
  | { readonly status: 'LOADING' }
  | { readonly status: 'SIGNED_OUT' }
  | {
      readonly status: 'SIGNED_IN'
      readonly user: User
      readonly needsTermsAcceptance: boolean | null
      readonly needsProfileSetup: boolean | null
    }

export const SessionContext = createContext<SessionState | null>(null)

export function useSession(): SessionState {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession must be used inside <SessionProvider>')
  return session
}

// For the screens behind the sign in, where a user is always there
export function useCurrentUser(): User {
  const session = useSession()
  if (session.status !== 'SIGNED_IN') throw new Error('No signed-in user')
  return session.user
}
