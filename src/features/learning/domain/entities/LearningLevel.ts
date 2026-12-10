// Last step passed for a definition, same values as LearningLevel.kt. Every
// exercise is a fill-in-the-blanks text: level 1 = place the given words,
// level 2 = first letter given, level 3 = empty blanks, level 4 = blank page.
// Levels 1 to 3 are passed with few blanks, then with many blanks.
export const LEARNING_LEVELS = [
  'NOT_STARTED',
  'LEVEL_1_FEW_BLANKS',
  'LEVEL_1_MANY_BLANKS',
  'LEVEL_2_FEW_BLANKS',
  'LEVEL_2_MANY_BLANKS',
  'LEVEL_3_FEW_BLANKS',
  'LEVEL_3_MANY_BLANKS',
  'LEVEL_4',
] as const
export type LearningLevel = (typeof LEARNING_LEVELS)[number]

export const isLearned = (level: LearningLevel): boolean => level === 'LEVEL_4'

// Number of levels shown on the timeline
export const LEVEL_COUNT = 4

// Number of fully passed levels (0 to 4), and whether the next level has been
// passed with few blanks only. Same values as LearningLevel.kt.
const STEPS: Record<LearningLevel, { completed: number; halfway: boolean }> = {
  NOT_STARTED: { completed: 0, halfway: false },
  LEVEL_1_FEW_BLANKS: { completed: 0, halfway: true },
  LEVEL_1_MANY_BLANKS: { completed: 1, halfway: false },
  LEVEL_2_FEW_BLANKS: { completed: 1, halfway: true },
  LEVEL_2_MANY_BLANKS: { completed: 2, halfway: false },
  LEVEL_3_FEW_BLANKS: { completed: 2, halfway: true },
  LEVEL_3_MANY_BLANKS: { completed: 3, halfway: false },
  LEVEL_4: { completed: 4, halfway: false },
}

export const completedLevels = (level: LearningLevel): number => STEPS[level].completed

export const isHalfway = (level: LearningLevel): boolean => STEPS[level].halfway

// Next step to pass, null once the definition is learned
export function nextLevel(level: LearningLevel): LearningLevel | null {
  return LEARNING_LEVELS[LEARNING_LEVELS.indexOf(level) + 1] ?? null
}

// A passed exercise moves to the next step, a failed one keeps the current step
export const afterExercise = (level: LearningLevel, passed: boolean): LearningLevel =>
  passed ? (nextLevel(level) ?? level) : level

export const levelIndex = (level: LearningLevel): number => LEARNING_LEVELS.indexOf(level)

// Number of learned definitions out of a total
export interface LearningProgress {
  readonly learned: number
  readonly total: number
}

export const EMPTY_PROGRESS: LearningProgress = { learned: 0, total: 0 }
