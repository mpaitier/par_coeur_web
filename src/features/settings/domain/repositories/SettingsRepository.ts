import type { ThemeMode } from '../entities/ThemeMode'

// Settings of this browser, like the DataStore of the phone
export interface SettingsRepository {
  getThemeMode(): ThemeMode
  setThemeMode(mode: ThemeMode): void
}
