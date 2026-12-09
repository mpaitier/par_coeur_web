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
