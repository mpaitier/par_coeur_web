import type { BackupError } from '../../domain/entities/AccountBackup'

// Same texts as the app, adapted to a browser
export const BACKUP_ERROR_MESSAGES: Record<BackupError, string> = {
  NOT_A_BACKUP: 'Ce fichier n’est pas une sauvegarde de Par cœur, ou il est abîmé.',
  NEWER_VERSION:
    'Cette sauvegarde vient d’une version plus récente de l’app. Recharge la page puis réessaie.',
  FILE: 'Le fichier n’a pas pu être lu.',
  NETWORK: 'Une image n’a pas pu être téléchargée. Vérifie ta connexion, ou exporte en JSON.',
}
