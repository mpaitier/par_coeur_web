import { createContext, useContext } from 'react'
import type { AuthRepository } from '../../features/auth/domain/repositories/AuthRepository'

// Repositories shared by the whole app, like AppContainer.kt on Android.
// Given through a React context so the tests can pass fakes instead of
// Firebase.
export interface AppContainer {
  readonly authRepository: AuthRepository
}

export const AppContainerContext = createContext<AppContainer | null>(null)

export function useAppContainer(): AppContainer {
  const container = useContext(AppContainerContext)
  if (!container) throw new Error('useAppContainer must be used inside <AppContainerContext>')
  return container
}
