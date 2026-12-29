import { isLearned, type LearningLevel } from './LearningLevel'

// How well something is known: the last result of a flashcard, or the level of
// a definition. ALMOST is also a definition between its first and last level.
// Same as Mastery.kt.
// The names are those of the flashcard statuses.
export const MASTERY_STATES = ['RIGHT', 'HINT', 'ALMOST', 'WRONG', 'NEW'] as const
export type MasteryState = (typeof MASTERY_STATES)[number]

// Number of definitions and flashcards in each state
export type Mastery = Readonly<Record<MasteryState, number>>

export const EMPTY_MASTERY: Mastery = { RIGHT: 0, HINT: 0, ALMOST: 0, WRONG: 0, NEW: 0 }

export const masteryOfLevel = (level: LearningLevel): MasteryState =>
  isLearned(level) ? 'RIGHT' : level === 'NOT_STARTED' ? 'NEW' : 'ALMOST'

export const addTo = (mastery: Mastery, state: MasteryState): Mastery => ({
  ...mastery,
  [state]: mastery[state] + 1,
})

export const masteryTotal = (mastery: Mastery): number =>
  MASTERY_STATES.reduce((total, state) => total + mastery[state], 0)

// Every definition and every flashcard is learned, and there is at least one
export const isAllLearned = (mastery: Mastery): boolean =>
  mastery.RIGHT > 0 && mastery.RIGHT === masteryTotal(mastery)
