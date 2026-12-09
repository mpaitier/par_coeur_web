import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import type { AppContainer } from '../core/di/AppContainer'
import { InMemoryListStore } from '../core/storage/InMemoryListStore'
import type { User } from '../features/auth/domain/entities/User'
import { LocalStorageRecentColorRepository } from '../features/color/data/repositories/LocalStorageRecentColorRepository'
import { CourseRepositoryImpl } from '../features/course/data/repositories/CourseRepositoryImpl'
import type { Course } from '../features/course/domain/entities/Course'
import { LocalStorageLastPlaceRepository } from '../features/year/data/repositories/LocalStorageLastPlaceRepository'
import { YearRepositoryImpl } from '../features/year/data/repositories/YearRepositoryImpl'
import type { StudyYear } from '../features/year/domain/entities/StudyYear'
import { FakeAuthRepository } from './FakeAuthRepository'
import { FakeProfileRepository } from './FakeProfileRepository'
import { FakeSchoolRepository } from './FakeSchoolRepository'

interface RenderAppOptions {
  readonly path?: string
  readonly user?: User | null
  // Username given to every user who signs in; empty: the profile step shows
  readonly username?: string
  readonly schools?: string[]
  // The server never says whether the profile step is needed (offline)
  readonly setupUnknown?: boolean
  readonly years?: StudyYear[]
  readonly courses?: Course[]
}

// Every test user has the id user-1 (see testUser)
export const TEST_USER_ID = 'user-1'

// Renders the whole app at the given address. The repositories are the real
// ones over memory stores, except auth and profile which are fakes.
export function renderApp({
  path = '/',
  user = null,
  username = 'Marie',
  schools = [],
  setupUnknown = false,
  years = [],
  courses = [],
}: RenderAppOptions = {}) {
  window.history.replaceState(null, '', path)
  const authRepository = new FakeAuthRepository(user)
  const profileRepository = new FakeProfileRepository()
  profileRepository.unknownSetup = setupUnknown
  if (username !== '') profileRepository.setProfile(TEST_USER_ID, { username })
  const yearStore = new InMemoryListStore({ [TEST_USER_ID]: years })
  const courseStore = new InMemoryListStore({ [TEST_USER_ID]: courses })
  const schoolRepository = new FakeSchoolRepository(schools)
  const container: AppContainer = {
    authRepository,
    profileRepository,
    schoolRepository,
    yearRepository: new YearRepositoryImpl(yearStore),
    courseRepository: new CourseRepositoryImpl(courseStore),
    lastPlaceRepository: new LocalStorageLastPlaceRepository(localStorage),
    recentColorRepository: new LocalStorageRecentColorRepository(localStorage),
  }
  const events = userEvent.setup()
  render(<App container={container} />)
  return {
    ...container,
    authRepository,
    profileRepository,
    schoolRepository,
    yearStore,
    courseStore,
    user: events,
  }
}
