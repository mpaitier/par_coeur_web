import { DEFAULT_FAB_POSITION, type FabPosition } from '../../domain/entities/FabPosition'
import { THEME_MODES, type ThemeMode } from '../../domain/entities/ThemeMode'
import type { SettingsRepository } from '../../domain/repositories/SettingsRepository'

// Stored as text, the name of the value, like SettingsModel.kt
const THEME_KEY = 'theme_mode'
// Stored as JSON: {"side":"LEFT","bottom":120}. The site only: the app has
// no floating buttons to move.
const FAB_POSITION_KEY = 'fab_position'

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

  getFabPosition(): FabPosition {
    try {
      const stored: unknown = JSON.parse(this.#storage.getItem(FAB_POSITION_KEY) ?? 'null')
      if (typeof stored !== 'object' || stored === null) return DEFAULT_FAB_POSITION
      const { side, bottom } = stored as Record<string, unknown>
      if ((side !== 'LEFT' && side !== 'RIGHT') || typeof bottom !== 'number') {
        return DEFAULT_FAB_POSITION
      }
      return { side, bottom: Math.max(0, bottom) }
    } catch {
      return DEFAULT_FAB_POSITION
    }
  }

  setFabPosition(position: FabPosition): void {
    try {
      this.#storage.setItem(FAB_POSITION_KEY, JSON.stringify(position))
    } catch {
      // The buttons then go back to their place when the page is reloaded
    }
  }
}
