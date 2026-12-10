import type { VisibilityChange } from '../../../../core/utils/visibility'
import type { Chapter } from '../entities/Chapter'

export interface ChapterRepository {
  // Chapters of every course
  observeChapters(userId: string, listener: (chapters: readonly Chapter[]) => void): () => void
  getChapters(userId: string): Promise<readonly Chapter[]>
  addChapter(userId: string, chapter: Chapter): Promise<void>
  renameChapter(userId: string, id: string, title: string): Promise<void>
  // Gives each chapter of the list the position matching its index, starting at 1
  reorderChapters(userId: string, orderedIds: readonly string[]): Promise<void>
  // Replaces the teachers of the chapter
  setTeachers(userId: string, chapterId: string, teacherIds: readonly string[]): Promise<void>
  updateVisibility(userId: string, changes: readonly VisibilityChange[]): Promise<void>
  deleteChapters(userId: string, ids: ReadonlySet<string>): Promise<void>
}
