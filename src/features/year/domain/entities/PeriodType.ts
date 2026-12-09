// Season of a period, which gives its color
export type Season = 'AUTUMN' | 'WINTER' | 'SPRING'

// How a year is split. Periods are numbered from 1: S1 and S2, or T1, T2 and T3.
export const PERIOD_TYPES = ['SEMESTER', 'TRIMESTER'] as const
export type PeriodType = (typeof PERIOD_TYPES)[number]

const SEASONS: Record<PeriodType, readonly Season[]> = {
  SEMESTER: ['AUTUMN', 'SPRING'],
  TRIMESTER: ['AUTUMN', 'WINTER', 'SPRING'],
}

export const periodsOf = (type: PeriodType): number[] => SEASONS[type].map((_, index) => index + 1)

export const isPeriodOf = (type: PeriodType, period: number): boolean =>
  Number.isInteger(period) && period >= 1 && period <= SEASONS[type].length

export function seasonOf(type: PeriodType, period: number): Season {
  const seasons = SEASONS[type]
  const index = Math.min(Math.max(period - 1, 0), seasons.length - 1)
  return seasons[index] as Season
}

// The period of the other type in the same season: S1 <-> T1, S2 <-> T3.
// T2 (winter) has no semester of its own and goes to S2.
export function convertPeriod(from: PeriodType, period: number, to: PeriodType): number {
  const index = SEASONS[to].indexOf(seasonOf(from, period))
  return index >= 0 ? index + 1 : SEASONS[to].length
}
