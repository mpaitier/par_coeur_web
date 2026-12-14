import type { LibraryEntry, LibraryItemType } from './LibraryEntry'

// What one user shares, as their page shows it. The username, school and
// promo come from their library entries: the profiles themselves stay
// private. Same as AuthorProfile.kt.
export interface AuthorProfile {
  readonly ownerId: string
  readonly username: string
  readonly school: string
  readonly promo: string
  // Shared courses, sorted by name: every shared item sits in one of them
  readonly courses: readonly LibraryEntry[]
  // Number of shared items of each type
  readonly counts: Readonly<Record<LibraryItemType, number>>
}
