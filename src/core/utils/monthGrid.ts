// Months of the calendar as "2027-01" texts, like YearMonth on Android
// (core/utils/MonthGrid.kt). Weeks start on Monday, as in France.

const DAYS_IN_WEEK = 7

export const monthOf = (date: string): string => date.slice(0, 7)

// A month later (or earlier when negative)
export function addMonths(month: string, count: number): string {
  const [year = 0, monthNumber = 1] = month.split('-').map(Number)
  const index = year * 12 + monthNumber - 1 + count
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, '0')}`
}

const daysIn = (month: string): number => {
  const [year = 0, monthNumber = 1] = month.split('-').map(Number)
  return new Date(Date.UTC(year, monthNumber, 0)).getUTCDate()
}

// The days of a month as ISO dates, with null for the blanks before the
// first day and after the last one, so that it cuts into whole weeks
export function monthGrid(month: string): (string | null)[] {
  // getUTCDay: 0 for Sunday; Monday comes first here
  const leading = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % DAYS_IN_WEEK
  const days = Array.from(
    { length: daysIn(month) },
    (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`,
  )
  const trailing = (DAYS_IN_WEEK - ((leading + days.length) % DAYS_IN_WEEK)) % DAYS_IN_WEEK
  return [...Array<null>(leading).fill(null), ...days, ...Array<null>(trailing).fill(null)]
}

export const WEEK_DAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'] as const
export const WEEK_DAY_NAMES = [
  'lundi',
  'mardi',
  'mercredi',
  'jeudi',
  'vendredi',
  'samedi',
  'dimanche',
] as const

// Months shown by the calendar: from monthsBefore before the current month to
// monthsAfter after it, widened so that every deadline month is in
export function calendarMonths(
  current: string,
  deadlineMonths: Iterable<string>,
  monthsBefore = 12,
  monthsAfter = 24,
): string[] {
  let first = addMonths(current, -monthsBefore)
  let last = addMonths(current, monthsAfter)
  for (const month of deadlineMonths) {
    if (month < first) first = month
    if (month > last) last = month
  }
  const months: string[] = []
  for (let month = first; month <= last; month = addMonths(month, 1)) months.push(month)
  return months
}

const monthTitleFormat = new Intl.DateTimeFormat('fr-FR', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

// "Janvier 2027"
export function monthTitle(month: string): string {
  const text = monthTitleFormat.format(new Date(`${month}-01T00:00:00Z`))
  return text.charAt(0).toLocaleUpperCase('fr-FR') + text.slice(1)
}
