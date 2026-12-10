import { createContext, useContext, type ReactNode } from 'react'

// What every top bar of the signed-in screens shows first: the navigation
// menu. Given by the layout of those screens, so each screen does not have
// to pass it; the sign in screens have none.
export const TopBarMenuContext = createContext<ReactNode>(null)

export const useTopBarMenu = (): ReactNode => useContext(TopBarMenuContext)
