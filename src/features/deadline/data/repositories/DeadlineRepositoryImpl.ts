import type { ListStore } from '../../../../core/storage/ListStore'
import type { Deadline } from '../../domain/entities/Deadline'
import type { DeadlineRepository } from '../../domain/repositories/DeadlineRepository'

export class DeadlineRepositoryImpl implements DeadlineRepository {
  readonly #store: ListStore<Deadline>

  constructor(store: ListStore<Deadline>) {
    this.#store = store
  }

  observeDeadlines(userId: string, listener: (deadlines: readonly Deadline[]) => void): () => void {
    return this.#store.observe(userId, listener)
  }

  getDeadlines(userId: string): Promise<readonly Deadline[]> {
    return this.#store.getAll(userId)
  }

  addDeadline(userId: string, deadline: Deadline): Promise<void> {
    return this.#store.update(userId, (deadlines) => [...deadlines, deadline])
  }

  updateDeadline(userId: string, deadline: Deadline): Promise<void> {
    return this.#store.update(userId, (deadlines) =>
      deadlines.map((it) => (it.id === deadline.id ? deadline : it)),
    )
  }

  deleteDeadlines(userId: string, ids: ReadonlySet<string>): Promise<void> {
    if (ids.size === 0) return Promise.resolve()
    return this.#store.update(userId, (deadlines) => deadlines.filter((it) => !ids.has(it.id)))
  }

  removeChapters(userId: string, chapterIds: ReadonlySet<string>): Promise<void> {
    if (chapterIds.size === 0) return Promise.resolve()
    return this.#store.update(userId, (deadlines) =>
      deadlines.map((deadline) =>
        deadline.chapterIds.some((id) => chapterIds.has(id))
          ? { ...deadline, chapterIds: deadline.chapterIds.filter((id) => !chapterIds.has(id)) }
          : deadline,
      ),
    )
  }
}
