import { THEME_MODES, type ThemeMode } from '../../domain/entities/ThemeMode'
import type { SettingsRepository } from '../../domain/repositories/SettingsRepository'

// Stored as text, the name of the value, like SettingsModel.kt
const THEME_KEY = 'theme_mode'

export class LocalStorageSettingsRepository implements SettingsRepository {
  readonly #storage: Storage

  constructor(storage: Storage) {
    this.#storage = storage
  }

  getThemeMode(): ThemeMode {
    try {
      const stored = this.#storage.getItem(THEME_KEY)
      return THEME_MODES.find((mode) => mode === stored) ?? 'SYSTEM'
    } catch {
      return 'SYSTEM'
    }
  }

  setThemeMode(mode: ThemeMode): void {
    try {
      this.#storage.setItem(THEME_KEY, mode)
    } catch {
      // The choice then only lasts until the page is closed
    }
  }
}
