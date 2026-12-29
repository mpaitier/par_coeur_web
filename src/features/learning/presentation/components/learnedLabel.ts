import type { LearningProgress } from '../../domain/entities/LearningLevel'

const part = ({ learned, total }: LearningProgress, noun: string): string[] =>
  total === 0 ? [] : [`${learned} / ${total} ${noun}${total > 1 ? 's' : ''}`]

// "Appris : 3 / 18 définitions · 25 / 226 flashcards", only with what there is
// to learn; null without anything
export function learnedLabel(
  definitions: LearningProgress,
  flashcards: LearningProgress,
): string | null {
  const parts = [...part(definitions, 'définition'), ...part(flashcards, 'flashcard')]
  return parts.length === 0 ? null : `Appris : ${parts.join(' · ')}`
}
