// New visibility of an item: isPublic is the choice of the user, isShared
// whether the item is really in the library (its parents are shared too)
export interface VisibilityChange {
  readonly id: string
  readonly isPublic: boolean
  readonly isShared: boolean
}

// Applies the changes to the items they name, leaves the others as they are
export function applyVisibility<T extends { id: string; isPublic: boolean; isShared: boolean }>(
  items: readonly T[],
  changes: readonly VisibilityChange[],
): T[] {
  const byId = new Map(changes.map((it) => [it.id, it]))
  return items.map((item) => {
    const change = byId.get(item.id)
    return change ? { ...item, isPublic: change.isPublic, isShared: change.isShared } : item
  })
}
