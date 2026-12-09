import { useMemo, useRef, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { AuthError } from '../../domain/entities/AuthError'
import type { AuthResult } from '../../domain/repositories/AuthRepository'
import { SignInWithGoogleUseCase } from '../../domain/usecases/SignInWithGoogleUseCase'
import { SignUpWithEmailUseCase } from '../../domain/usecases/SignUpWithEmailUseCase'

export interface SignUpUiState {
  readonly email: string
  readonly password: string
  readonly confirmation: string
  readonly isLoading: boolean
  readonly error: AuthError | null
  // Checked here and not in the domain: it is only about what was typed
  readonly passwordsMismatch: boolean
}

const INITIAL_STATE: SignUpUiState = {
  email: '',
  password: '',
  confirmation: '',
  isLoading: false,
  error: null,
  passwordsMismatch: false,
}

export function useSignUpViewModel() {
  const { authRepository } = useAppContainer()
  const useCases = useMemo(
    () => ({
      signUpWithEmail: new SignUpWithEmailUseCase(authRepository),
      signInWithGoogle: new SignInWithGoogleUseCase(authRepository),
    }),
    [authRepository],
  )
  const [state, setState] = useState(INITIAL_STATE)
  const busy = useRef(false)

  const submit = async (action: () => Promise<AuthResult<unknown>>) => {
    if (busy.current) return
    busy.current = true
    setState((s) => ({ ...s, isLoading: true, error: null }))
    const result = await action()
    busy.current = false
    setState((s) => ({ ...s, isLoading: false, error: result.ok ? null : result.error }))
  }

  return {
    state,
    onEmailChange: (email: string) => setState((s) => ({ ...s, email, error: null })),
    onPasswordChange: (password: string) =>
      setState((s) => ({ ...s, password, error: null, passwordsMismatch: false })),
    onConfirmationChange: (confirmation: string) =>
      setState((s) => ({ ...s, confirmation, error: null, passwordsMismatch: false })),
    signUp: () => {
      if (state.password !== state.confirmation) {
        setState((s) => ({ ...s, passwordsMismatch: true }))
        return Promise.resolve()
      }
      return submit(() => useCases.signUpWithEmail.execute(state.email, state.password))
    },
    signInWithGoogle: () => submit(() => useCases.signInWithGoogle.execute()),
  }
}
