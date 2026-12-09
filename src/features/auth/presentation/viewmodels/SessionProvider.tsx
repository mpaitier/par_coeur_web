import { useEffect, useState, type ReactNode } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { ObserveProfileSetupUseCase } from '../../../account/domain/usecases/ObserveProfileSetupUseCase'
import type { User } from '../../domain/entities/User'
import { ObserveCurrentUserUseCase } from '../../domain/usecases/ObserveCurrentUserUseCase'
import { SessionContext, type SessionState } from './session'

// The answer about the profile step, with the user it belongs to: an answer
// for the previous user is never used for the next one
interface ProfileSetup {
  readonly userId: string
  readonly needsSetup: boolean | null
}

// Follows the current user and whether they still have to choose a
// username, for the whole app, like SessionViewModel on Android
export function SessionProvider({ children }: { children: ReactNode }) {
  const { authRepository, profileRepository } = useAppContainer()
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [profileSetup, setProfileSetup] = useState<ProfileSetup | null>(null)

  useEffect(() => new ObserveCurrentUserUseCase(authRepository).execute(setUser), [authRepository])

  const userId = user?.id
  useEffect(() => {
    if (userId === undefined) return undefined
    return new ObserveProfileSetupUseCase(profileRepository).execute(userId, (needsSetup) =>
      setProfileSetup({ userId, needsSetup }),
    )
  }, [profileRepository, userId])

  let session: SessionState
  if (user === undefined) {
    session = { status: 'LOADING' }
  } else if (user === null) {
    session = { status: 'SIGNED_OUT' }
  } else {
    const needsProfileSetup = profileSetup?.userId === user.id ? profileSetup.needsSetup : null
    session = { status: 'SIGNED_IN', user, needsProfileSetup }
  }

  return <SessionContext value={session}>{children}</SessionContext>
}
