import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import type { LearningLevel } from './LearningLevel'

// The four exercises, one per level. Levels 1 to 3 are fill-in-the-blanks
// texts. Same as Exercise.kt.
export type ExerciseKind =
  // Level 1: the missing words are given below the text and placed in the blanks
  | 'PLACE_WORDS'
  // Level 2: the first letter of each missing word is given
  | 'FIRST_LETTER'
  // Level 3: nothing is given
  | 'EMPTY_BLANKS'
  // Level 4: the whole definition is written from memory
  | 'BLANK_PAGE'

// A piece of the definition text: kept as is, or hidden behind a blank to fill
export type ExercisePart =
  | { readonly type: 'TEXT'; readonly text: string }
  | { readonly type: 'BLANK'; readonly index: number; readonly answer: string }

export type BlankPart = Extract<ExercisePart, { type: 'BLANK' }>

// targetLevel is the step reached if the exercise is passed. choices holds
// the words to place, shuffled, for PLACE_WORDS only.
export interface Exercise {
  readonly definitionId: string
  readonly term: string
  readonly content: string
  readonly targetLevel: LearningLevel
  readonly kind: ExerciseKind
  readonly parts: readonly ExercisePart[]
  readonly choices: readonly string[]
  // Images of the definition, shown as a hint
  readonly images: readonly ElementImage[]
}

export const blanksOf = (exercise: Exercise): BlankPart[] =>
  exercise.parts.filter((part): part is BlankPart => part.type === 'BLANK')

// SAME: written as expected, MISSING: forgotten, EXTRA: written but not expected
export type DiffKind = 'SAME' | 'MISSING' | 'EXTRA'

export interface DiffSegment {
  readonly text: string
  readonly kind: DiffKind
}

// Result of a blank page: the differences with the definition, character by
// character. An exact copy passes at once; otherwise the user judges the errors.
export interface BlankPageResult {
  readonly segments: readonly DiffSegment[]
}

export const isExact = (result: BlankPageResult): boolean =>
  result.segments.every((segment) => segment.kind === 'SAME')

export const errorCount = (result: BlankPageResult): number =>
  result.segments.filter((segment) => segment.kind !== 'SAME').length
