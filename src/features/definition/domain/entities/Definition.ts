import type { LearningLevel } from '../../../learning/domain/entities/LearningLevel'

// A definition with the progress of the user, put back together from the
// collections "definitions" (the text, shareable) and "progress" (private)
export interface Definition {
  readonly id: string
  readonly chapterId: string
  readonly term: string
  readonly content: string
  readonly isPublic: boolean
  readonly isShared: boolean
  readonly sourceId: string
  // From the progress; NOT_STARTED while there is no progress document
  readonly level: LearningLevel
  // Times of the exercises, in epoch milliseconds
  readonly practiceDates: readonly number[]
}
