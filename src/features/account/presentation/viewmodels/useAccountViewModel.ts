import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { AuthError } from '../../../auth/domain/entities/AuthError'
import type { Reauthentication } from '../../../auth/domain/entities/Reauthentication'
import type { User } from '../../../auth/domain/entities/User'
import type { AuthResult } from '../../../auth/domain/repositories/AuthRepository'
import { SendPasswordResetUseCase } from '../../../auth/domain/usecases/SendPasswordResetUseCase'
import { SignOutUseCase } from '../../../auth/domain/usecases/SignOutUseCase'
import {
  DeleteAccountUseCase,
  LinkPasswordUseCase,
  RefreshUserUseCase,
  SendEmailVerificationUseCase,
} from '../../domain/usecases/AccountUseCases'

// Confirmation of an action that went well
export type AccountMessage = 'VERIFICATION_SENT' | 'PASSWORD_EMAIL_SENT' | 'PASSWORD_SET'

export interface AccountUiState {
  readonly isWorking: boolean
  // Last action started, named after its confirmation: tells which section
  // shows the result
  readonly action: AccountMessage | null
  readonly error: AuthError | null
  readonly passwordsMismatch: boolean
  readonly message: AccountMessage | null
}

const IDLE: AccountUiState = {
  isWorking: false,
  action: null,
  error: null,
  passwordsMismatch: false,
  message: null,
}

// Account tab of the settings, like AccountViewModel.kt. After a sign out or
// a deletion, the router goes back to the sign in by itself.
export function useAccountViewModel(user: User) {
  const { authRepository, userDataRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      refresh: new RefreshUserUseCase(authRepository),
      sendVerification: new SendEmailVerificationUseCase(authRepository),
      sendPasswordReset: new SendPasswordResetUseCase(authRepository),
      linkPassword: new LinkPasswordUseCase(authRepository),
      signOut: new SignOutUseCase(authRepository),
      deleteAccount: new DeleteAccountUseCase(authRepository, userDataRepository),
    }),
    [authRepository, userDataRepository],
  )
  const [state, setState] = useState(IDLE)
  const busy = useRef(false)

  // The address may have been verified in the meantime, from the link of the email
  useEffect(() => void actions.refresh.execute(), [actions])

  // One action at a time: the buttons are disabled while it runs
  const perform = async (
    onSuccess: AccountMessage | null,
    action: () => Promise<AuthResult<void>>,
  ) => {
    if (busy.current) return
    busy.current = true
    setState({ ...IDLE, isWorking: true, action: onSuccess })
    const result = await action()
    busy.current = false
    setState((current) => ({
      ...current,
      isWorking: false,
      error: result.ok ? null : result.error,
      message: result.ok ? onSuccess : null,
    }))
  }

  return {
    state,
    resendVerification: () =>
      void perform('VERIFICATION_SENT', () => actions.sendVerification.execute()),
    sendPasswordChangeEmail: () =>
      void perform('PASSWORD_EMAIL_SENT', () =>
        actions.sendPasswordReset.execute(user.email ?? ''),
      ),
    linkPassword: (password: string, confirmation: string) => {
      if (password !== confirmation) {
        setState((current) => ({ ...current, passwordsMismatch: true, error: null }))
        return
      }
      void perform('PASSWORD_SET', () => actions.linkPassword.execute(password))
    },
    deleteAccount: (reauthentication: Reauthentication) =>
      void perform(null, () => actions.deleteAccount.execute(user.id, reauthentication)),
    // Called when a dialog opens, so it does not show the result of a previous action
    clearFeedback: () => setState((current) => ({ ...IDLE, isWorking: current.isWorking })),
    signOut: () => void actions.signOut.execute(),
  }
}
