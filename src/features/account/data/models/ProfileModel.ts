// Firestore document users/{userId}. username is written only with its
// reservation in usernames/{username}, in the same transaction.
export interface ProfileModel {
  readonly username: string
  readonly school: string
  readonly promo: string
}

export const USERNAME_FIELD = 'username'

const text = (value: unknown): string => (typeof value === 'string' ? value : '')

// Missing or unknown fields are tolerated, like on Android
export function readProfileModel(data: Record<string, unknown>): ProfileModel {
  return { username: text(data.username), school: text(data.school), promo: text(data.promo) }
}
