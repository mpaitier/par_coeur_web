import type { ListStore } from '../../../../core/storage/ListStore'
import type { Chapter } from '../../domain/entities/Chapter'
import type { ChapterRepository } from '../../domain/repositories/ChapterRepository'

export class ChapterRepositoryImpl implements ChapterRepository {
  readonly #store: ListStore<Chapter>

  constructor(store: ListStore<Chapter>) {
    this.#store = store
  }

  observeChapters(userId: string, listener: (chapters: readonly Chapter[]) => void): () => void {
    return this.#store.observe(userId, listener)
  }

  getChapters(userId: string): Promise<readonly Chapter[]> {
    return this.#store.getAll(userId)
  }

  setTeachers(userId: string, chapterId: string, teacherIds: readonly string[]): Promise<void> {
    return this.#store.update(userId, (chapters) =>
      chapters.map((chapter) => (chapter.id === chapterId ? { ...chapter, teacherIds } : chapter)),
    )
  }

  deleteChapters(userId: string, ids: ReadonlySet<string>): Promise<void> {
    return this.#store.update(userId, (chapters) => chapters.filter((it) => !ids.has(it.id)))
  }
}
