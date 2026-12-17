import type {
  DuplicatePolicy,
  ExportFormat,
  SkipReason,
  TermSeparator,
  TransferKind,
} from '../../domain/entities/TermList'

// The texts of the import and the export, the same as strings.xml on Android

// Name of the two tabs of a chapter
export const KIND_LABELS: Record<TransferKind, string> = {
  DEFINITIONS: 'Définitions',
  FLASHCARDS: 'Flashcards',
}

export const SEPARATOR_LABELS: Record<TermSeparator, string> = {
  TAB: 'Tabulation',
  SEMICOLON: 'Point-virgule ;',
  COLON: 'Deux-points :',
  COMMA: 'Virgule ,',
}

export const POLICY_LABELS: Record<DuplicatePolicy, string> = {
  SKIP: 'Ignorer',
  REPLACE: 'Remplacer',
  KEEP_BOTH: 'Garder les deux',
}

export const POLICY_INFOS: Record<DuplicatePolicy, string> = {
  SKIP: 'Un terme déjà dans le chapitre, ou plus haut dans la liste, n’est pas importé.',
  REPLACE:
    'Le terme déjà dans le chapitre prend la nouvelle définition et garde sa progression et ses images. Si un terme revient plusieurs fois dans la liste, sa dernière définition est gardée.',
  KEEP_BOTH: 'Tout est importé, même les termes déjà présents.',
}

export const DUPLICATE_LABELS: Record<DuplicatePolicy, string> = {
  SKIP: 'Doublon, ignoré',
  REPLACE: 'Doublon, sa définition remplace l’autre',
  KEEP_BOTH: 'Doublon, ajouté quand même',
}

export const SKIP_REASON_LABELS: Record<SkipReason, string> = {
  NO_SEPARATOR: 'pas de séparateur',
  EMPTY_TERM: 'terme vide',
  EMPTY_CONTENT: 'définition vide',
}

export const FORMAT_LABELS: Record<ExportFormat, string> = {
  CSV: 'CSV',
  TEXT: 'Tabulations',
}

export const FORMAT_INFOS: Record<ExportFormat, string> = {
  CSV: 'Colonnes séparées par des points-virgules, pour Excel, LibreOffice ou Google Sheets.',
  TEXT: 'Terme et définition séparés par une tabulation : le format qu’importent Quizlet et Anki.',
}

// "1 définition", "3 définitions": in French, 0 and 1 take the singular
export const plural = (count: number, singular: string, pluralForm = `${singular}s`): string =>
  `${count} ${count > 1 ? pluralForm : singular}`
