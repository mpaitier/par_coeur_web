import type { UsernameError } from '../../domain/entities/UsernameError'
import { USERNAME_MAX_LENGTH, USERNAME_MIN_LENGTH } from '../../domain/usecases/usernameRules'

// Same texts as the Android app (res/values/strings.xml)
export const USERNAME_HELP = `De ${USERNAME_MIN_LENGTH} à ${USERNAME_MAX_LENGTH} caractères : lettres sans accent, chiffres, _ . et -. Les majuscules comptent.`

const MESSAGES: Record<UsernameError, string> = {
  TOO_SHORT: `Entre ${USERNAME_MIN_LENGTH} et ${USERNAME_MAX_LENGTH} caractères`,
  TOO_LONG: `Entre ${USERNAME_MIN_LENGTH} et ${USERNAME_MAX_LENGTH} caractères`,
  INVALID_CHARACTERS: 'Seulement des lettres sans accent, des chiffres, _ . et -',
  TAKEN: 'Ce nom d’utilisateur est déjà pris',
  NETWORK: 'Il faut être connecté à Internet pour choisir un nom d’utilisateur',
  UNKNOWN: 'Le nom d’utilisateur n’a pas pu être enregistré. Réessayer plus tard.',
}

export const usernameErrorMessage = (error: UsernameError): string => MESSAGES[error]
