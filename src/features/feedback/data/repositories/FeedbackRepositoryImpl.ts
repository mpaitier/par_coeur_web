import type { ListStore } from '../../../../core/storage/ListStore'
import type { Feedback } from '../../domain/entities/Feedback'
import type { FeedbackRepository } from '../../domain/repositories/FeedbackRepository'

// Written through a ListStore: Firestore on the site, memory in the tests.
// Offline, the feedback waits in the cache and leaves with the network.
export class FeedbackRepositoryImpl implements FeedbackRepository {
  readonly #store: ListStore<Feedback>

  constructor(store: ListStore<Feedback>) {
    this.#store = store
  }

  addFeedback(userId: string, feedback: Feedback): Promise<void> {
    return this.#store.update(userId, (items) => [...items, feedback])
  }
}
