import { createContext, useContext } from 'react'
import type { ProfileRepository } from '../../features/account/domain/repositories/ProfileRepository'
import type { SchoolRepository } from '../../features/account/domain/repositories/SchoolRepository'
import type { AuthRepository } from '../../features/auth/domain/repositories/AuthRepository'
import type { RecentColorRepository } from '../../features/color/domain/repositories/RecentColorRepository'
import type { CourseRepository } from '../../features/course/domain/repositories/CourseRepository'
import type { LastPlaceRepository } from '../../features/year/domain/repositories/LastPlaceRepository'
import type { YearRepository } from '../../features/year/domain/repositories/YearRepository'

// Repositories shared by the whole app, like AppContainer.kt on Android.
// Given through a React context so the tests can pass fakes instead of
// Firebase.
export interface AppContainer {
  readonly authRepository: AuthRepository
  readonly profileRepository: ProfileRepository
  readonly schoolRepository: SchoolRepository
  readonly yearRepository: YearRepository
  readonly courseRepository: CourseRepository
  readonly lastPlaceRepository: LastPlaceRepository
  readonly recentColorRepository: RecentColorRepository
}

export const AppContainerContext = createContext<AppContainer | null>(null)

export function useAppContainer(): AppContainer {
  const container = useContext(AppContainerContext)
  if (!container) throw new Error('useAppContainer must be used inside <AppContainerContext>')
  return container
}
