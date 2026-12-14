// A user found by their username in the library, before their page is
// opened. Same as AuthorSummary.kt.
export interface AuthorSummary {
  readonly ownerId: string
  readonly username: string
  readonly school: string
  readonly promo: string
}
