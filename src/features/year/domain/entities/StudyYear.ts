import type { ArgbColor } from '../../../../core/utils/color'
import type { PeriodType } from './PeriodType'

// Year of study, from the first to the fifth year after the baccalauréat
export const STUDY_LEVELS = ['FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH'] as const
export type StudyLevel = (typeof STUDY_LEVELS)[number]

export const levelNumber = (level: StudyLevel): number => STUDY_LEVELS.indexOf(level) + 1

// How a level is named: DEGREE gives L1, L2, L3, M1, M2; YEAR gives
// "1re année" to "5e année"
export const LEVEL_NAMINGS = ['DEGREE', 'YEAR'] as const
export type LevelNaming = (typeof LEVEL_NAMINGS)[number]

// A year of study of the user. Its courses are split between its periods.
// color only marks the year in the list: the courses keep their own color.
// Two years can have the same level, after repeating a year for example.
export interface StudyYear {
  readonly id: string
  readonly level: StudyLevel
  readonly naming: LevelNaming
  readonly color: ArgbColor
  readonly periodType: PeriodType
  // Creation time in epoch milliseconds, orders two years of the same level
  readonly createdAt: number
}

export const DEFAULT_YEAR_COLOR: ArgbColor = -12627531 // 0xFF3F51B5

// A period of a year: where a course lives, and where the app opens.
// yearId is empty for the courses created before years existed.
export interface YearPlace {
  readonly yearId: string
  readonly period: number
}

export const UNPLACED: YearPlace = { yearId: '', period: 0 }

export const isUnplaced = (place: YearPlace): boolean => place.yearId === ''
