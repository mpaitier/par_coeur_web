import { useEffect, useState, type ReactNode } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { ObserveCurrentUserUseCase } from '../../domain/usecases/ObserveCurrentUserUseCase'
import { SessionContext, type SessionState } from './session'

// Follows the current user for the whole app, like SessionViewModel on Android
export function SessionProvider({ children }: { children: ReactNode }) {
  const { authRepository } = useAppContainer()
  const [session, setSession] = useState<SessionState>({ status: 'LOADING' })

  useEffect(
    () =>
      new ObserveCurrentUserUseCase(authRepository).execute((user) =>
        setSession(user ? { status: 'SIGNED_IN', user } : { status: 'SIGNED_OUT' }),
      ),
    [authRepository],
  )

  return <SessionContext value={session}>{children}</SessionContext>
}
