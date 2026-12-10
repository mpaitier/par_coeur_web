import { applyVisibility, type VisibilityChange } from '../../../../core/utils/visibility'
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

  addChapter(userId: string, chapter: Chapter): Promise<void> {
    return this.#store.update(userId, (chapters) => [...chapters, chapter])
  }

  renameChapter(userId: string, id: string, title: string): Promise<void> {
    return this.#change(userId, id, (chapter) => ({ ...chapter, title }))
  }

  reorderChapters(userId: string, orderedIds: readonly string[]): Promise<void> {
    const positions = new Map(orderedIds.map((id, index) => [id, index + 1]))
    return this.#store.update(userId, (chapters) =>
      chapters.map((chapter) => {
        const position = positions.get(chapter.id)
        return position === undefined || position === chapter.position
          ? chapter
          : { ...chapter, position }
      }),
    )
  }

  setTeachers(userId: string, chapterId: string, teacherIds: readonly string[]): Promise<void> {
    return this.#change(userId, chapterId, (chapter) => ({ ...chapter, teacherIds }))
  }

  updateVisibility(userId: string, changes: readonly VisibilityChange[]): Promise<void> {
    if (changes.length === 0) return Promise.resolve()
    return this.#store.update(userId, (items) => applyVisibility(items, changes))
  }

  deleteChapters(userId: string, ids: ReadonlySet<string>): Promise<void> {
    if (ids.size === 0) return Promise.resolve()
    return this.#store.update(userId, (chapters) => chapters.filter((it) => !ids.has(it.id)))
  }

  #change(userId: string, id: string, transform: (chapter: Chapter) => Chapter): Promise<void> {
    return this.#store.update(userId, (chapters) =>
      chapters.map((chapter) => (chapter.id === id ? transform(chapter) : chapter)),
    )
  }
}
