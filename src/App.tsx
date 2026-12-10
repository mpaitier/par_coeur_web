import { useState } from 'react'
import { createBrowserRouter } from 'react-router'
import { RouterProvider } from 'react-router/dom'
import { AppContainerContext, type AppContainer } from './core/di/AppContainer'
import { ThemeProvider } from './core/theme/ThemeProvider'
import { SessionProvider } from './features/auth/presentation/viewmodels/SessionProvider'
import { appRoutes } from './navigation/appRoutes'

export function App({ container }: { readonly container: AppContainer }) {
  // Created once, on the first render
  const [router] = useState(() => createBrowserRouter(appRoutes))
  return (
    <AppContainerContext value={container}>
      <ThemeProvider>
        <SessionProvider>
          <RouterProvider router={router} />
        </SessionProvider>
      </ThemeProvider>
    </AppContainerContext>
  )
}
