// Dates without time are handled as ISO text ("2027-01-12"), like the
// deadlines in Firestore: they compare as text and never shift with the time
// zone.

// Today in the time zone of the browser
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

const DAY_MILLIS = 86_400_000

// Days from one ISO date to another, negative when "to" is before "from"
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MILLIS)
}

// Same texts as countdownLabel() on Android: Passée, Aujourd’hui, Demain, J-9
export function countdownLabel(date: string, today: string): string {
  const days = daysBetween(today, date)
  if (days < 0) return 'Passée'
  if (days === 0) return 'Aujourd’hui'
  if (days === 1) return 'Demain'
  return `J-${days}`
}

// The ISO date a number of days later (or earlier when negative)
export function addDays(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MILLIS).toISOString().slice(0, 10)
}

const fullDate = new Intl.DateTimeFormat('fr-FR', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

// "mardi 12 janvier 2027", like the full date formatter on Android
export const fullDateLabel = (date: string): string =>
  fullDate.format(new Date(`${date}T00:00:00Z`))

// Same with a capital letter, at the start of a title
export const capitalize = (text: string): string =>
  text.charAt(0).toLocaleUpperCase('fr-FR') + text.slice(1)

// The Monday of the week of a date, as LocalDate.with(previousOrSame(MONDAY))
export function mondayOf(date: string): string {
  // getUTCDay: 0 for Sunday; Monday comes first here
  const daysSinceMonday = (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7
  return addDays(date, -daysSinceMonday)
}
