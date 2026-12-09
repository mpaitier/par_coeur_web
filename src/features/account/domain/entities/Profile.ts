// What the user tells about themselves, shown later with the items they share.
// username is unique among all users and case sensitive; empty until chosen.
export interface Profile {
  readonly username: string
  readonly school: string
  readonly promo: string
}

export const EMPTY_PROFILE: Profile = { username: '', school: '', promo: '' }
