import type { StudyYear } from '../entities/StudyYear'

export type YearChanges = Pick<StudyYear, 'level' | 'naming' | 'color' | 'periodType'>

export interface YearRepository {
  // Sorted by level, then by creation
  observeYears(userId: string, listener: (years: readonly StudyYear[]) => void): () => void
  getYears(userId: string): Promise<readonly StudyYear[]>
  addYear(userId: string, year: StudyYear): Promise<void>
  updateYear(userId: string, id: string, changes: YearChanges): Promise<void>
  deleteYear(userId: string, id: string): Promise<void>
}
