import { useMemo, useRef, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { AuthError } from '../../domain/entities/AuthError'
import type { AuthResult } from '../../domain/repositories/AuthRepository'
import { SendPasswordResetUseCase } from '../../domain/usecases/SendPasswordResetUseCase'
import { SignInWithEmailUseCase } from '../../domain/usecases/SignInWithEmailUseCase'
import { SignInWithGoogleUseCase } from '../../domain/usecases/SignInWithGoogleUseCase'

export interface SignInUiState {
  readonly email: string
  readonly password: string
  readonly isLoading: boolean
  readonly error: AuthError | null
  // Address the reset email was sent to, shown under the form
  readonly resetEmailSentTo: string | null
}

const INITIAL_STATE: SignInUiState = {
  email: '',
  password: '',
  isLoading: false,
  error: null,
  resetEmailSentTo: null,
}

// No navigation here: once signed in, the router leaves this screen on its
// own because it follows the session (see navigation/guards.tsx)
export function useSignInViewModel() {
  const { authRepository } = useAppContainer()
  const useCases = useMemo(
    () => ({
      signInWithEmail: new SignInWithEmailUseCase(authRepository),
      signInWithGoogle: new SignInWithGoogleUseCase(authRepository),
      sendPasswordReset: new SendPasswordResetUseCase(authRepository),
    }),
    [authRepository],
  )
  const [state, setState] = useState(INITIAL_STATE)
  // One request at a time: the buttons are disabled while it runs. A ref and
  // not the state, so two quick clicks cannot both get through.
  const busy = useRef(false)

  const submit = async (action: () => Promise<AuthResult<unknown>>, onSuccess?: () => void) => {
    if (busy.current) return
    busy.current = true
    setState((s) => ({ ...s, isLoading: true, error: null, resetEmailSentTo: null }))
    const result = await action()
    busy.current = false
    if (result.ok) onSuccess?.()
    setState((s) => ({ ...s, isLoading: false, error: result.ok ? null : result.error }))
  }

  return {
    state,
    onEmailChange: (email: string) => setState((s) => ({ ...s, email, error: null })),
    onPasswordChange: (password: string) => setState((s) => ({ ...s, password, error: null })),
    signIn: () => submit(() => useCases.signInWithEmail.execute(state.email, state.password)),
    signInWithGoogle: () => submit(() => useCases.signInWithGoogle.execute()),
    sendPasswordReset: () =>
      submit(
        () => useCases.sendPasswordReset.execute(state.email),
        () => setState((s) => ({ ...s, resetEmailSentTo: state.email.trim() })),
      ),
  }
}
