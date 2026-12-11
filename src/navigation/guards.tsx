import { useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useSession } from '../features/auth/presentation/viewmodels/session'
import { ImageCleanup } from '../features/image/presentation/sync/ImageCleanup'
import { LibrarySync } from '../features/library/presentation/sync/LibrarySync'
import { TopBarMenuContext } from '../shared/components/topBarMenu'
import { destinationOf } from './mainDestination'
import { MainMenu } from './MainMenu'
import { Routes } from './routes'

// Where the user wanted to go before being sent to the sign in
interface FromState {
  readonly from?: string
}

// Right after a sign in, how long to wait for the server to tell whether
// the profile step comes first, before opening the app anyway. Same value
// as PROFILE_SETUP_WAIT_MILLIS on Android.
export const PROFILE_SETUP_WAIT_MILLIS = 3_000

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

// Screens of the app itself: the profile step comes first while the user
// has no username. If the server does not answer in time (offline), the app
// opens anyway and the step shows as soon as the answer comes.
export function RequireProfile() {
  const session = useSession()
  const location = useLocation()
  const needsSetup = session.status === 'SIGNED_IN' ? session.needsProfileSetup : null
  const [waitIsOver, setWaitIsOver] = useState(false)

  useEffect(() => {
    if (needsSetup !== null) return undefined
    const timer = setTimeout(() => setWaitIsOver(true), PROFILE_SETUP_WAIT_MILLIS)
    return () => clearTimeout(timer)
  }, [needsSetup])

  if (needsSetup === true) {
    // Kept to come back here once the profile is done
    const state: FromState = { from: location.pathname + location.search }
    return <Navigate to={Routes.profileSetup} replace state={state} />
  }
  if (needsSetup === null && !waitIsOver) return null
  return (
    <TopBarMenuContext value={<MainMenu current={destinationOf(location.pathname)} />}>
      {session.status === 'SIGNED_IN' && <LibrarySync userId={session.user.id} />}
      {session.status === 'SIGNED_IN' && <ImageCleanup userId={session.user.id} />}
      <Outlet />
    </TopBarMenuContext>
  )
}

// The profile step, left as soon as the username is reserved
export function ProfileSetupOnly() {
  const session = useSession()
  const location = useLocation()
  if (session.status === 'SIGNED_IN' && session.needsProfileSetup === false) {
    const from = (location.state as FromState | null)?.from
    return <Navigate to={from ?? Routes.home} replace />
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
