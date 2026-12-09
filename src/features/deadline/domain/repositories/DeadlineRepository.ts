import type { Deadline } from '../entities/Deadline'

export interface DeadlineRepository {
  observeDeadlines(userId: string, listener: (deadlines: readonly Deadline[]) => void): () => void
  getDeadlines(userId: string): Promise<readonly Deadline[]>
  deleteDeadlines(userId: string, ids: ReadonlySet<string>): Promise<void>
  // Takes deleted chapters out of the chapters to revise
  removeChapters(userId: string, chapterIds: ReadonlySet<string>): Promise<void>
}
