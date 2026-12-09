// Same values as Visibility.kt: the real state of a shared item, read by the
// Firestore rules and the library queries
export const VISIBILITY_PUBLIC = 'PUBLIC'
export const VISIBILITY_PRIVATE = 'PRIVATE'

export const visibilityOf = (shared: boolean): string =>
  shared ? VISIBILITY_PUBLIC : VISIBILITY_PRIVATE
