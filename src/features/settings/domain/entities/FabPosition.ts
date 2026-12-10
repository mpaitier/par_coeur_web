// Where the floating buttons sit, once moved: against the left or right edge
// of the window, at some distance from its bottom. The same for every screen.
export type FabSide = 'LEFT' | 'RIGHT'

export interface FabPosition {
  readonly side: FabSide
  // Distance from the bottom of the window, in pixels
  readonly bottom: number
}

export const DEFAULT_FAB_POSITION: FabPosition = { side: 'RIGHT', bottom: 24 }
