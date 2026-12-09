import type { Chapter } from '../entities/Chapter'

export interface ChapterRepository {
  observeChapters(userId: string, listener: (chapters: readonly Chapter[]) => void): () => void
  getChapters(userId: string): Promise<readonly Chapter[]>
  setTeachers(userId: string, chapterId: string, teacherIds: readonly string[]): Promise<void>
  deleteChapters(userId: string, ids: ReadonlySet<string>): Promise<void>
}
