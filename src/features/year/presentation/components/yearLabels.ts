import type { PeriodType, Season } from '../../domain/entities/PeriodType'
import {
  levelNumber,
  type LevelNaming,
  type StudyLevel,
  type StudyYear,
} from '../../domain/entities/StudyYear'

// Same texts as the Android app (res/values/strings.xml)
const DEGREE_LABELS = ['L1', 'L2', 'L3', 'M1', 'M2']
const YEAR_LABELS = ['1re année', '2e année', '3e année', '4e année', '5e année']

// "L1" or "1re année"
export const levelLabel = (level: StudyLevel, naming: LevelNaming): string =>
  (naming === 'DEGREE' ? DEGREE_LABELS : YEAR_LABELS)[levelNumber(level) - 1] ?? ''

export const yearLabel = (year: StudyYear): string => levelLabel(year.level, year.naming)

// "S1" or "T3"
export const periodLabel = (type: PeriodType, period: number): string =>
  `${type === 'SEMESTER' ? 'S' : 'T'}${period}`

export const periodTypeLabel = (type: PeriodType): string =>
  type === 'SEMESTER' ? 'Semestres' : 'Trimestres'

// "L1 · S1"
export const yearPlaceLabel = (year: StudyYear, period: number): string =>
  `${yearLabel(year)} · ${periodLabel(year.periodType, period)}`

export const courseCountLabel = (count: number): string => `${count} cours`

// Soft fixed colors of the seasons, the same in light and dark themes:
// maple leaves in autumn, ice in winter, cherry blossoms in spring
export const SEASON_COLORS: Record<Season, string> = {
  AUTUMN: '#F2A766',
  WINTER: '#C4E4F2',
  SPRING: '#F7C5D7',
}

// Dark text, readable on the three season colors
export const SEASON_CONTENT_COLOR = '#2B2D33'
