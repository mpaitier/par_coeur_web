import type { ElementImage } from '../../../image/domain/entities/ElementImage'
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
  // Shown with the content, in this order
  readonly images: readonly ElementImage[]
  // From the progress; NOT_STARTED while there is no progress document
  readonly level: LearningLevel
  // Times of the exercises, in epoch milliseconds
  readonly practiceDates: readonly number[]
  // Creation time in epoch milliseconds, 0 for the definitions created before
  // it was recorded (Android 0.4.0-beta.2)
  readonly createdAt: number
}

// A definition about to be added: the repository gives its creation time
export type NewDefinition = Omit<Definition, 'createdAt'>
