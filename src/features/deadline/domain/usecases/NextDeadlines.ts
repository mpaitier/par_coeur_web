import type { Deadline } from '../entities/Deadline'

// For each course, its closest deadline from today on. Past deadlines are
// ignored, courses without upcoming deadline are absent. ISO dates compare
// as text. Same as GetNextDeadlinesUseCase.kt.
export function nextDeadlines(
  deadlines: readonly Deadline[],
  today: string,
): ReadonlyMap<string, Deadline> {
  const next = new Map<string, Deadline>()
  for (const deadline of deadlines) {
    if (deadline.date < today) continue
    const current = next.get(deadline.courseId)
    if (!current || deadline.date < current.date) next.set(deadline.courseId, deadline)
  }
  return next
}

// Deadlines of one course from today on, the closest first
export function upcomingDeadlines(
  deadlines: readonly Deadline[],
  courseId: string,
  today: string,
): Deadline[] {
  return deadlines
    .filter((it) => it.courseId === courseId && it.date >= today)
    .sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))
}
