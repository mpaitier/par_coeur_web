import type { ArgbColor } from '../../../../core/utils/color'
import type { RecentColorRepository } from '../repositories/RecentColorRepository'

export const MAX_RECENT_COLORS = 12

export class GetRecentColorsUseCase {
  readonly #repository: RecentColorRepository

  constructor(repository: RecentColorRepository) {
    this.#repository = repository
  }

  execute(): readonly ArgbColor[] {
    return this.#repository.getRecentColors()
  }
}

// Puts a color first in the recent colors. A color already present moves to
// the front, and only the 12 most recent are kept.
export class AddRecentColorUseCase {
  readonly #repository: RecentColorRepository

  constructor(repository: RecentColorRepository) {
    this.#repository = repository
  }

  execute(color: ArgbColor): void {
    const current = this.#repository.getRecentColors()
    this.#repository.setRecentColors(
      [color, ...current.filter((it) => it !== color)].slice(0, MAX_RECENT_COLORS),
    )
  }
}
