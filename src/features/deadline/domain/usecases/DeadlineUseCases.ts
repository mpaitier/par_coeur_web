import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import type { Deadline, DeadlineDetails, DeadlineForm } from '../entities/Deadline'
import type { DeadlineRepository } from '../repositories/DeadlineRepository'

const collator = new Intl.Collator('fr')

const byDateThenTitle = (a: Deadline, b: Deadline): number =>
  a.date < b.date ? -1 : a.date > b.date ? 1 : collator.compare(a.title, b.title)

// Positive whole numbers only, without duplicates, the most distant reminder
// first, like normalizeReminderDays() on Android
export const normalizeReminderDays = (days: readonly number[]): number[] =>
  [...new Set(days.filter((it) => Number.isInteger(it) && it > 0))].sort((a, b) => b - a)

// Every deadline of a course, past ones included, from the earliest
export const deadlinesOfCourse = (deadlines: readonly Deadline[], courseId: string): Deadline[] =>
  deadlines.filter((it) => it.courseId === courseId).sort(byDateThenTitle)

// Every deadline with its course and chapters, sorted by date. A deadline
// whose course no longer exists is left out. Same as GetDeadlineDetailsUseCase.kt.
export function deadlineDetails(
  deadlines: readonly Deadline[],
  courses: readonly Course[],
  chapters: readonly Chapter[],
): DeadlineDetails[] {
  const coursesById = new Map(courses.map((it) => [it.id, it]))
  const chaptersById = new Map(chapters.map((it) => [it.id, it]))
  return [...deadlines].sort(byDateThenTitle).flatMap((deadline) => {
    const course = coursesById.get(deadline.courseId)
    if (!course) return []
    return [
      {
        deadline,
        course,
        chapters: deadline.chapterIds.flatMap((id) => {
          const chapter = chaptersById.get(id)
          return chapter ? [chapter] : []
        }),
      },
    ]
  })
}

// Deadlines grouped by ISO date
export function detailsByDate(
  details: readonly DeadlineDetails[],
): ReadonlyMap<string, readonly DeadlineDetails[]> {
  const byDate = new Map<string, DeadlineDetails[]>()
  for (const item of details) {
    const list = byDate.get(item.deadline.date)
    if (list) list.push(item)
    else byDate.set(item.deadline.date, [item])
  }
  return byDate
}

// The form cleaned like on Android: title trimmed, chapters and reminders
// without duplicates. null when the title is blank.
function cleanForm(form: DeadlineForm): DeadlineForm | null {
  const title = form.title.trim()
  if (title === '') return null
  return {
    title,
    date: form.date,
    chapterIds: [...new Set(form.chapterIds)],
    reminderDays: normalizeReminderDays(form.reminderDays),
  }
}

export class AddDeadlineUseCase {
  readonly #repository: DeadlineRepository
  readonly #newId: () => string

  constructor(repository: DeadlineRepository, newId: () => string = () => crypto.randomUUID()) {
    this.#repository = repository
    this.#newId = newId
  }

  async execute(userId: string, courseId: string, form: DeadlineForm): Promise<Deadline | null> {
    const clean = cleanForm(form)
    if (!clean) return null
    const deadline: Deadline = { id: this.#newId(), courseId, ...clean }
    await this.#repository.addDeadline(userId, deadline)
    return deadline
  }
}

export class UpdateDeadlineUseCase {
  readonly #repository: DeadlineRepository

  constructor(repository: DeadlineRepository) {
    this.#repository = repository
  }

  // false when the title is blank or the deadline no longer exists
  async execute(userId: string, id: string, form: DeadlineForm): Promise<boolean> {
    const clean = cleanForm(form)
    if (!clean) return false
    const current = (await this.#repository.getDeadlines(userId)).find((it) => it.id === id)
    if (!current) return false
    await this.#repository.updateDeadline(userId, { ...current, ...clean })
    return true
  }
}

export class DeleteDeadlineUseCase {
  readonly #repository: DeadlineRepository

  constructor(repository: DeadlineRepository) {
    this.#repository = repository
  }

  execute(userId: string, id: string): Promise<void> {
    return this.#repository.deleteDeadlines(userId, new Set([id]))
  }
}
