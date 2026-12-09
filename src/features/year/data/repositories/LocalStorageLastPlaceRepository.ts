import type { YearPlace } from '../../domain/entities/StudyYear'
import type { LastPlaceRepository } from '../../domain/repositories/LastPlaceRepository'

const KEY = 'last_place'

// In the browser, like the SharedPreferences of the phone: each browser opens
// where it was left
export class LocalStorageLastPlaceRepository implements LastPlaceRepository {
  readonly #storage: Storage

  constructor(storage: Storage) {
    this.#storage = storage
  }

  get(): YearPlace | null {
    try {
      const parsed: unknown = JSON.parse(this.#storage.getItem(KEY) ?? 'null')
      if (typeof parsed !== 'object' || parsed === null) return null
      const { yearId, period } = parsed as Record<string, unknown>
      if (typeof yearId !== 'string' || typeof period !== 'number') return null
      return { yearId, period }
    } catch {
      return null
    }
  }

  set(place: YearPlace): void {
    try {
      this.#storage.setItem(KEY, JSON.stringify(place))
    } catch {
      // Nothing to do: the site then opens on the years
    }
  }

  clear(): void {
    try {
      this.#storage.removeItem(KEY)
    } catch {
      // Same as above
    }
  }
}
