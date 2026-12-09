import { Navigate, type RouteObject } from 'react-router'
import { ProfileSetupScreen } from '../features/account/presentation/screens/ProfileSetupScreen'
import { SignInScreen } from '../features/auth/presentation/screens/SignInScreen'
import { SignUpScreen } from '../features/auth/presentation/screens/SignUpScreen'
import { HomeScreen } from '../features/home/presentation/screens/HomeScreen'
import { ProfileSetupOnly, RedirectIfSignedIn, RequireAuth, RequireProfile } from './guards'
import { Routes } from './routes'

export const appRoutes: RouteObject[] = [
  {
    element: <RedirectIfSignedIn />,
    children: [
      { path: Routes.signIn, element: <SignInScreen /> },
      { path: Routes.signUp, element: <SignUpScreen /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <ProfileSetupOnly />,
        children: [{ path: Routes.profileSetup, element: <ProfileSetupScreen /> }],
      },
      {
        element: <RequireProfile />,
        children: [{ path: Routes.home, element: <HomeScreen /> }],
      },
    ],
  },
  // Unknown address: back to the home, or to the sign in through RequireAuth
  { path: '*', element: <Navigate to={Routes.home} replace /> },
]
