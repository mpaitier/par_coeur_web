import type { ExerciseOrder } from '../entities/ExerciseSeries'
import { shuffled, type RandomSource } from './random'

const collator = new Intl.Collator('fr')

// Puts the items of a series in the chosen order, like ExerciseOrdering.kt.
// label is what the alphabetical order reads (term of a definition, question
// of a flashcard), compared the French way. Ties are broken by the other key,
// so the items created before the time was recorded (all at 0) come in
// alphabetical order.
export function inExerciseOrder<T>(
  items: readonly T[],
  order: ExerciseOrder,
  random: RandomSource,
  createdAt: (item: T) => number,
  label: (item: T) => string,
): T[] {
  const byLabel = (a: T, b: T) => collator.compare(label(a), label(b))
  const byCreation = (a: T, b: T) => createdAt(a) - createdAt(b)
  switch (order) {
    case 'RANDOM':
      return shuffled(items, random)
    case 'CREATION':
      return [...items].sort((a, b) => byCreation(a, b) || byLabel(a, b))
    case 'ALPHABETICAL':
      return [...items].sort((a, b) => byLabel(a, b) || byCreation(a, b))
  }
}
