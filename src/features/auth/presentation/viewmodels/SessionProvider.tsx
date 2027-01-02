import { useEffect, useState, type ReactNode } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { markSignedIn } from '../../../../core/utils/signedInMark'
import { ObserveProfileSetupUseCase } from '../../../account/domain/usecases/ObserveProfileSetupUseCase'
import { ObserveTermsAcceptanceUseCase } from '../../../moderation/domain/usecases/TermsUseCases'
import type { User } from '../../domain/entities/User'
import { ObserveCurrentUserUseCase } from '../../domain/usecases/ObserveCurrentUserUseCase'
import { SessionContext, type SessionState } from './session'

// An answer about a step before the site (terms, profile), with the user it
// belongs to: an answer for the previous user is never used for the next one
interface StepAnswer {
  readonly userId: string
  readonly needed: boolean | null
}

const answerFor = (answer: StepAnswer | null, userId: string): boolean | null =>
  answer?.userId === userId ? answer.needed : null

// Follows the current user, whether they still have to accept the terms of
// use and whether they still have to choose a username, for the whole app,
// like SessionViewModel on Android
export function SessionProvider({ children }: { children: ReactNode }) {
  const { authRepository, profileRepository, termsRepository } = useAppContainer()
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [terms, setTerms] = useState<StepAnswer | null>(null)
  const [profileSetup, setProfileSetup] = useState<StepAnswer | null>(null)

  useEffect(() => new ObserveCurrentUserUseCase(authRepository).execute(setUser), [authRepository])

  // Not while the session is being restored: the answer is not known yet
  useEffect(() => {
    if (user !== undefined) markSignedIn(user !== null)
  }, [user])

  const userId = user?.id
  useEffect(() => {
    if (userId === undefined) return undefined
    return new ObserveTermsAcceptanceUseCase(termsRepository).execute(userId, (needed) =>
      setTerms({ userId, needed }),
    )
  }, [termsRepository, userId])
  useEffect(() => {
    if (userId === undefined) return undefined
    return new ObserveProfileSetupUseCase(profileRepository).execute(userId, (needed) =>
      setProfileSetup({ userId, needed }),
    )
  }, [profileRepository, userId])

  let session: SessionState
  if (user === undefined) {
    session = { status: 'LOADING' }
  } else if (user === null) {
    session = { status: 'SIGNED_OUT' }
  } else {
    session = {
      status: 'SIGNED_IN',
      user,
      needsTermsAcceptance: answerFor(terms, user.id),
      needsProfileSetup: answerFor(profileSetup, user.id),
    }
  }

  return <SessionContext value={session}>{children}</SessionContext>
}
