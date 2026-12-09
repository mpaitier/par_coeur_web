// An exam or a test of a course, same fields as DeadlineModel.kt
export interface Deadline {
  readonly id: string
  readonly courseId: string
  readonly title: string
  // ISO date, "2027-01-12"
  readonly date: string
  // Chapters to revise
  readonly chapterIds: readonly string[]
  // Reminders, in days before the date
  readonly reminderDays: readonly number[]
}
