import type { FlashcardResult } from '../../domain/entities/Flashcard'

// Same texts and fixed colors as the Android app (FlashcardMarks.kt): a result
// reads the same in light and dark mode
export const RESULT_LABELS: Record<FlashcardResult, string> = {
  WRONG: 'Faux',
  ALMOST: 'Presque',
  HINT: 'Vrai avec l’indice',
  RIGHT: 'Vrai',
}

export const RESULT_COLORS: Record<FlashcardResult, string> = {
  WRONG: '#F44336',
  ALMOST: '#FF9800',
  HINT: '#2196F3',
  RIGHT: '#4CAF50',
}

const shortDate = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' })

// "08/12/2026" under a flashcard of the grid, or "Jamais révisée"
export const shortReviewLabel = (reviewedAt: number | undefined): string =>
  reviewedAt === undefined ? 'Jamais révisée' : shortDate.format(new Date(reviewedAt))
