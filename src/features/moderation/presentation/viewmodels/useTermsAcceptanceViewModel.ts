import { useMemo } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { SignOutUseCase } from '../../../auth/domain/usecases/SignOutUseCase'
import { AcceptTermsUseCase } from '../../domain/usecases/TermsUseCases'

// The router leaves the terms once they are accepted, or once signed out,
// like TermsViewModel.kt
export function useTermsAcceptanceViewModel(userId: string) {
  const { termsRepository, authRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      accept: new AcceptTermsUseCase(termsRepository),
      signOut: new SignOutUseCase(authRepository),
    }),
    [termsRepository, authRepository],
  )
  return {
    accept: () => actions.accept.execute(userId),
    signOut: () => void actions.signOut.execute(),
  }
}
