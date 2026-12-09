import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import type { User } from '../features/auth/domain/entities/User'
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
}

// Renders the whole app at the given address, with fake repositories
export function renderApp({
  path = '/',
  user = null,
  username = 'Marie',
  schools = [],
  setupUnknown = false,
}: RenderAppOptions = {}) {
  window.history.replaceState(null, '', path)
  const authRepository = new FakeAuthRepository(user)
  const profileRepository = new FakeProfileRepository()
  const schoolRepository = new FakeSchoolRepository(schools)
  profileRepository.unknownSetup = setupUnknown
  // Every test user has the id user-1 (see testUser)
  if (username !== '') profileRepository.setProfile('user-1', { username })
  const events = userEvent.setup()
  render(<App container={{ authRepository, profileRepository, schoolRepository }} />)
  return { authRepository, profileRepository, schoolRepository, user: events }
}
