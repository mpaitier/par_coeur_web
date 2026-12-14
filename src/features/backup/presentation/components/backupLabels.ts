import { countLabel } from '../../../library/presentation/components/libraryLabels'
import type { BackupError } from '../../domain/entities/AccountBackup'

// Same texts as the app, adapted to a browser
export const BACKUP_ERROR_MESSAGES: Record<BackupError, string> = {
  NOT_A_BACKUP: 'Ce fichier n’est pas une sauvegarde de Par cœur, ou il est abîmé.',
  NEWER_VERSION:
    'Cette sauvegarde vient d’une version plus récente de l’app. Recharge la page puis réessaie.',
  FILE: 'Le fichier n’a pas pu être lu.',
  NETWORK: 'Une image n’a pas pu être téléchargée. Vérifie ta connexion, ou exporte en JSON.',
}

// "2 cours, 3 chapitres, 10 définitions, 4 flashcards, 1 échéance"
export function backupCounts(counts: {
  readonly courses: number
  readonly chapters: number
  readonly definitions: number
  readonly flashcards: number
  readonly deadlines: number
}): string {
  return [
    countLabel('COURSE', counts.courses),
    countLabel('CHAPTER', counts.chapters),
    countLabel('DEFINITION', counts.definitions),
    countLabel('FLASHCARD', counts.flashcards),
    `${counts.deadlines} ${counts.deadlines < 2 ? 'échéance' : 'échéances'}`,
  ].join(', ')
}

// After an import: the images over the limit
export const linkedImagesLabel = (count: number): string =>
  count < 2
    ? `${count} image dépasse la limite et reste en lien vers son ancienne adresse.`
    : `${count} images dépassent la limite et restent en lien vers leur ancienne adresse.`
