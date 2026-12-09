import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import type { User } from '../features/auth/domain/entities/User'
import { FakeAuthRepository } from './FakeAuthRepository'

// Renders the whole app at the given address, with a fake auth
export function renderApp({ path = '/', user = null }: { path?: string; user?: User | null } = {}) {
  window.history.replaceState(null, '', path)
  const authRepository = new FakeAuthRepository(user)
  const events = userEvent.setup()
  render(<App container={{ authRepository }} />)
  return { authRepository, user: events }
}
