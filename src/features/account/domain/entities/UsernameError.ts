// Why a username was refused
export type UsernameError =
  | 'TOO_SHORT'
  | 'TOO_LONG'
  // Only letters without accents, digits, "_", "." and "-"
  | 'INVALID_CHARACTERS'
  // Already chosen by another user
  | 'TAKEN'
  // The check needs the server: offline, the username cannot be reserved
  | 'NETWORK'
  // Any other failure of the server
  | 'UNKNOWN'
