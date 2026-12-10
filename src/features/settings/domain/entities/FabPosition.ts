// Where a floating button sits, once moved: against the left or right edge
// of the window, at some distance from its bottom. Each button has its own
// place, the same on every screen.
export type FabSide = 'LEFT' | 'RIGHT'

export interface FabPosition {
  readonly side: FabSide
  // Distance from the bottom of the window, in pixels
  readonly bottom: number
}

// The floating buttons that can be moved: "+ Nouveau…" and "Exercice"
export const FAB_IDS = ['add', 'exercise'] as const
export type FabId = (typeof FAB_IDS)[number]

// Bottom right, the exercise button above the add button
export const DEFAULT_FAB_POSITIONS: Record<FabId, FabPosition> = {
  add: { side: 'RIGHT', bottom: 24 },
  exercise: { side: 'RIGHT', bottom: 92 },
}
