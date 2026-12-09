// The user as the auth provider describes it
export interface UserModel {
  readonly id: string
  readonly email: string | null
  readonly isEmailVerified: boolean
  // Firebase provider ids: "password", "google.com"...
  readonly providerIds: readonly string[]
}
