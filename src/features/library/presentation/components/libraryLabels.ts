import type { LibraryEntry, LibraryItemType } from '../../domain/entities/LibraryEntry'
import { levelLabel, periodLabel } from '../../../year/presentation/components/yearLabels'

export const TYPE_LABELS: Record<LibraryItemType, string> = {
  COURSE: 'Cours',
  CHAPTER: 'Chapitre',
  DEFINITION: 'Définition',
  FLASHCARD: 'Flashcard',
}

export const ADD_LABELS: Record<LibraryItemType, string> = {
  COURSE: 'Ajouter à mes cours',
  CHAPTER: 'Ajouter à un cours',
  DEFINITION: 'Ajouter à un chapitre',
  FLASHCARD: 'Ajouter à un chapitre',
}

export const ADDED_LABELS: Record<LibraryItemType, string> = {
  COURSE: 'Cours déjà ajouté',
  CHAPTER: 'Chapitre déjà ajouté',
  DEFINITION: 'Définition déjà ajoutée',
  FLASHCARD: 'Flashcard déjà ajoutée',
}

// "L1 · S1": the year and period where the author keeps the item, null
// without a year
export function entryPlaceLabel(entry: LibraryEntry): string | null {
  if (entry.level === null || entry.periodType === null) return null
  return `${levelLabel(entry.level, entry.naming)} · ${periodLabel(entry.periodType, entry.period)}`
}

// Where the item comes from: the course of a chapter, the course and chapter
// of a definition or a flashcard
export function entrySourceLabel(entry: LibraryEntry): string | null {
  switch (entry.type) {
    case 'COURSE':
      return null
    case 'CHAPTER':
      return entry.courseName
    case 'DEFINITION':
    case 'FLASHCARD':
      return `${entry.courseName} › ${entry.chapterTitle}`
  }
}

// Courses never have related items: only what sits inside something
export const relatedLabel = (type: LibraryItemType, count: number): string =>
  type === 'COURSE' || type === 'CHAPTER'
    ? `Voir les cours associés (${count})`
    : `Voir les chapitres et cours associés (${count})`

const COUNT_WORDS: Record<LibraryItemType, readonly [string, string]> = {
  COURSE: ['cours', 'cours'],
  CHAPTER: ['chapitre', 'chapitres'],
  DEFINITION: ['définition', 'définitions'],
  FLASHCARD: ['flashcard', 'flashcards'],
}

// "1 chapitre", "3 chapitres", "0 chapitre": French puts 0 and 1 in the singular
export function countLabel(type: LibraryItemType, count: number): string {
  const [one, many] = COUNT_WORDS[type]
  return `${count} ${count < 2 ? one : many}`
}
