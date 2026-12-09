// Errors the screens know how to explain. The data layer translates the
// errors of the auth provider into these values.
export type AuthError =
  // Wrong email or password, or no account for this email: the provider
  // does not tell them apart, on purpose
  | 'INVALID_CREDENTIALS'
  | 'INVALID_EMAIL'
  | 'EMAIL_ALREADY_USED'
  | 'WEAK_PASSWORD'
  | 'TOO_MANY_REQUESTS'
  | 'NETWORK'
  // Web only: the Google window was closed, or blocked by the browser
  | 'CANCELLED'
  | 'POPUP_BLOCKED'
  | 'UNKNOWN'

// Thrown by the data source, caught by the repository
export class AuthException extends Error {
  readonly error: AuthError

  constructor(error: AuthError, options?: ErrorOptions) {
    super(error, options)
    this.name = 'AuthException'
    this.error = error
  }
}
