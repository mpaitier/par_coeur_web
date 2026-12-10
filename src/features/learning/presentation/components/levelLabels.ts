import type { LearningLevel } from '../../domain/entities/LearningLevel'

// Same texts as the Android app (res/values/strings.xml)
const LEVEL_LABELS: Record<LearningLevel, string> = {
  NOT_STARTED: 'Pas commencée',
  LEVEL_1_FEW_BLANKS: 'Niveau 1 · peu de trous',
  LEVEL_1_MANY_BLANKS: 'Niveau 1 · beaucoup de trous',
  LEVEL_2_FEW_BLANKS: 'Niveau 2 · peu de trous',
  LEVEL_2_MANY_BLANKS: 'Niveau 2 · beaucoup de trous',
  LEVEL_3_FEW_BLANKS: 'Niveau 3 · peu de trous',
  LEVEL_3_MANY_BLANKS: 'Niveau 3 · beaucoup de trous',
  LEVEL_4: 'Niveau 4 · feuille blanche',
}

export const levelLabel = (level: LearningLevel): string => LEVEL_LABELS[level]

const dateFormat = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'medium' })

// "Dernière révision : 6 déc. 2026", or "Jamais révisée"
export const lastPracticeLabel = (lastPracticedAt: number | undefined): string =>
  lastPracticedAt === undefined
    ? 'Jamais révisée'
    : `Dernière révision : ${dateFormat.format(new Date(lastPracticedAt))}`

// Same for a chapter or a course, from its most recent review: "Dernière
// révision : 6 déc. 2026", or "Pas encore de révision"
export const groupReviewLabel = (lastReviewedAt: number | undefined): string =>
  lastReviewedAt === undefined ? 'Pas encore de révision' : lastPracticeLabel(lastReviewedAt)
