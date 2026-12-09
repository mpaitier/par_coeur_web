// Same minimum as Firebase: checking it here avoids a network call for nothing
export const MIN_PASSWORD_LENGTH = 6

// Light check only, the provider has the final word on the format.
// Same rule as AuthValidation.kt on Android.
export function isEmailFormatValid(email: string): boolean {
  const at = email.indexOf('@')
  return (
    at > 0 &&
    at === email.lastIndexOf('@') &&
    email.indexOf('.', at) > at + 1 &&
    !email.endsWith('.') &&
    !/\s/.test(email)
  )
}
