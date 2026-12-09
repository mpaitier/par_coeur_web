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

// Number of learned definitions out of a total
export interface LearningProgress {
  readonly learned: number
  readonly total: number
}

export const EMPTY_PROGRESS: LearningProgress = { learned: 0, total: 0 }
