import { useEffect, useLayoutEffect, useMemo, useState, type ReactNode } from 'react'
import { useAppContainer } from '../di/AppContainer'
import { ThemeContext, type ThemeState } from './theme'

const DARK_QUERY = '(prefers-color-scheme: dark)'

// matchMedia is missing in some test environments
const systemQuery = (): MediaQueryList | null =>
  typeof window.matchMedia === 'function' ? window.matchMedia(DARK_QUERY) : null

// Light or dark, as chosen in the settings. The choice is written on the
// html element (data-theme), which theme.css reads.
export function ThemeProvider({ children }: { readonly children: ReactNode }) {
  const { settingsRepository } = useAppContainer()
  const [mode, setModeState] = useState(() => settingsRepository.getThemeMode())
  const [systemDark, setSystemDark] = useState(() => systemQuery()?.matches ?? false)

  useEffect(() => {
    const query = systemQuery()
    if (!query) return undefined
    const onChange = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const isDark = mode === 'DARK' || (mode === 'SYSTEM' && systemDark)
  // Before the paint, so the page never flashes in the other theme
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = isDark ? 'dark' : 'light'
  }, [isDark])

  const theme = useMemo(
    (): ThemeState => ({
      mode,
      isDark,
      setMode: (next) => {
        settingsRepository.setThemeMode(next)
        setModeState(next)
      },
    }),
    [mode, isDark, settingsRepository],
  )
  return <ThemeContext value={theme}>{children}</ThemeContext>
}
