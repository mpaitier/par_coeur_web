import type { ArgbColor } from '../../../../core/utils/color'

// Colors chosen lately, most recent first
export interface RecentColorRepository {
  getRecentColors(): readonly ArgbColor[]
  setRecentColors(colors: readonly ArgbColor[]): void
}
