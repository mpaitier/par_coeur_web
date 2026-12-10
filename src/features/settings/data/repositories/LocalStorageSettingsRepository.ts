import {
  DEFAULT_FAB_POSITIONS,
  type FabId,
  type FabPosition,
} from '../../domain/entities/FabPosition'
import { THEME_MODES, type ThemeMode } from '../../domain/entities/ThemeMode'
import type { SettingsRepository } from '../../domain/repositories/SettingsRepository'

// Stored as text, the name of the value, like SettingsModel.kt
const THEME_KEY = 'theme_mode'
// Stored as JSON, one place per button:
// {"add":{"side":"LEFT","bottom":120},"exercise":{...}}. The site only: the
// app has no floating buttons to move.
const FAB_POSITIONS_KEY = 'fab_positions'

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

  getFabPosition(id: FabId): FabPosition {
    const stored = this.#readFabPositions()[id]
    if (typeof stored !== 'object' || stored === null) return DEFAULT_FAB_POSITIONS[id]
    const { side, bottom } = stored as Record<string, unknown>
    if ((side !== 'LEFT' && side !== 'RIGHT') || typeof bottom !== 'number') {
      return DEFAULT_FAB_POSITIONS[id]
    }
    return { side, bottom: Math.max(0, bottom) }
  }

  setFabPosition(id: FabId, position: FabPosition): void {
    try {
      const positions = { ...this.#readFabPositions(), [id]: position }
      this.#storage.setItem(FAB_POSITIONS_KEY, JSON.stringify(positions))
    } catch {
      // The button then goes back to its place when the page is reloaded
    }
  }

  #readFabPositions(): Record<string, unknown> {
    try {
      const stored: unknown = JSON.parse(this.#storage.getItem(FAB_POSITIONS_KEY) ?? 'null')
      return typeof stored === 'object' && stored !== null
        ? (stored as Record<string, unknown>)
        : {}
    } catch {
      return {}
    }
  }
}
