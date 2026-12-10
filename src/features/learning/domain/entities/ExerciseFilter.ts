import type { LearningLevel } from './LearningLevel'

// Definitions kept by the exercises: those whose level is between from and
// to, bounds included, in the chosen chapters. chapterIds is null when there
// is nothing to choose, inside a chapter for instance.
export interface ExerciseFilter {
  readonly from: LearningLevel
  readonly to: LearningLevel
  readonly chapterIds: ReadonlySet<string> | null
}
