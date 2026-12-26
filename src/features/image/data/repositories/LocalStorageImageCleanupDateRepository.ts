import type { ImageCleanupDateRepository } from '../../domain/repositories/ImageCleanupDateRepository'

// Same keys as ImageCleanupDates.kt, one per user
const KEY_PREFIX = 'image_cleanup_'

export class LocalStorageImageCleanupDateRepository implements ImageCleanupDateRepository {
  readonly #storage: Storage

  constructor(storage: Storage) {
    this.#storage = storage
  }

  get(userId: string): number {
    try {
      return Number(this.#storage.getItem(`${KEY_PREFIX}${userId}`)) || 0
    } catch {
      return 0
    }
  }

  set(userId: string, millis: number): void {
    try {
      this.#storage.setItem(`${KEY_PREFIX}${userId}`, String(millis))
    } catch {
      // The clean-up then runs again at the next opening
    }
  }
}
