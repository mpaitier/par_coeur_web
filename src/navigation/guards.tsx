import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../features/auth/presentation/viewmodels/session'
import { Routes } from './routes'

// Where the user wanted to go before being sent to the sign in
interface FromState {
  readonly from?: string
}

// Screens behind the sign in. Nothing is shown while the session is being
// restored, so a signed-in user never sees the sign in screen flash by.
export function RequireAuth() {
  const session = useSession()
  const location = useLocation()
  if (session.status === 'LOADING') return null
  if (session.status === 'SIGNED_OUT') {
    const state: FromState = { from: location.pathname + location.search }
    return <Navigate to={Routes.signIn} replace state={state} />
  }
  return <Outlet />
}

// Sign in and sign up: left on their own as soon as someone is signed in,
// back to the page that was asked for. replace: going back must not return
// to the sign in.
export function RedirectIfSignedIn() {
  const session = useSession()
  const location = useLocation()
  if (session.status === 'LOADING') return null
  if (session.status === 'SIGNED_IN') {
    const from = (location.state as FromState | null)?.from
    return <Navigate to={from ?? Routes.home} replace />
  }
  return <Outlet />
}
