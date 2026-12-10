import { createContext, useContext } from 'react'
import type { ThemeMode } from '../../features/settings/domain/entities/ThemeMode'

export interface ThemeState {
  readonly mode: ThemeMode
  // What is shown now: the choice, or the browser's when the mode is SYSTEM
  readonly isDark: boolean
  readonly setMode: (mode: ThemeMode) => void
}

export const ThemeContext = createContext<ThemeState | null>(null)

export function useTheme(): ThemeState {
  const theme = useContext(ThemeContext)
  if (!theme) throw new Error('useTheme must be used inside <ThemeProvider>')
  return theme
}
