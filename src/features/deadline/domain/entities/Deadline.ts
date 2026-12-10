import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'

// An exam or a test of a course, same fields as DeadlineModel.kt
export interface Deadline {
  readonly id: string
  readonly courseId: string
  readonly title: string
  // ISO date, "2027-01-12"
  readonly date: string
  // Chapters to revise
  readonly chapterIds: readonly string[]
  // Reminders, in days before the date, the most distant first. The app on
  // the phone sends them; the site only lets the user choose them.
  readonly reminderDays: readonly number[]
}

export const DEFAULT_REMINDER_DAYS: readonly number[] = [7]

// A new deadline is a week ahead by default, like on Android
export const DEFAULT_DAYS_AHEAD = 7

// What the user fills in the deadline dialog
export interface DeadlineForm {
  readonly title: string
  readonly date: string
  readonly chapterIds: readonly string[]
  readonly reminderDays: readonly number[]
}

// A deadline with its course and the chapters it lists, for the calendar
export interface DeadlineDetails {
  readonly deadline: Deadline
  readonly course: Course
  readonly chapters: readonly Chapter[]
}
