import type { AuthError } from '../../domain/entities/AuthError'

// Same texts as the Android app (res/values/strings.xml). CANCELLED shows
// nothing: closing the Google window is not a mistake.
const MESSAGES: Record<AuthError, string | null> = {
  INVALID_CREDENTIALS: 'E-mail ou mot de passe incorrect',
  INVALID_EMAIL: 'Adresse e-mail invalide',
  EMAIL_ALREADY_USED: 'Un compte existe déjà avec cette adresse',
  WEAK_PASSWORD: 'Mot de passe trop court (6 caractères minimum)',
  TOO_MANY_REQUESTS: 'Trop de tentatives. Nouvel essai possible dans quelques minutes.',
  NETWORK: 'Pas de connexion internet',
  REQUIRES_RECENT_LOGIN:
    'Pour cette action, il faut s’être connecté récemment. Se déconnecter puis se reconnecter, et réessayer.',
  USER_MISMATCH: 'Ce compte Google n’est pas celui qui est connecté',
  CANCELLED: null,
  POPUP_BLOCKED:
    'Le navigateur a bloqué la fenêtre de connexion Google. Autoriser les fenêtres pour ce site, puis réessayer.',
  UNKNOWN: 'Une erreur est survenue, merci de réessayer',
}

export const authErrorMessage = (error: AuthError | null): string | null =>
  error ? MESSAGES[error] : null
