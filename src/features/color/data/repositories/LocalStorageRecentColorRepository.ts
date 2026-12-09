import type { ArgbColor } from '../../../../core/utils/color'
import type { RecentColorRepository } from '../../domain/repositories/RecentColorRepository'

const KEY = 'recent_colors'

// Saved in the browser only, like the SharedPreferences of the phone: recent
// colors are a device preference, not shared data. Storage can be missing or
// full (private browsing): the colors are then simply not remembered.
export class LocalStorageRecentColorRepository implements RecentColorRepository {
  readonly #storage: Storage

  constructor(storage: Storage) {
    this.#storage = storage
  }

  getRecentColors(): readonly ArgbColor[] {
    try {
      const parsed: unknown = JSON.parse(this.#storage.getItem(KEY) ?? '[]')
      return Array.isArray(parsed)
        ? parsed.filter((it): it is number => typeof it === 'number' && Number.isInteger(it))
        : []
    } catch {
      return []
    }
  }

  setRecentColors(colors: readonly ArgbColor[]): void {
    try {
      this.#storage.setItem(KEY, JSON.stringify(colors))
    } catch {
      // Nothing to do: the colors are only a convenience
    }
  }
}
