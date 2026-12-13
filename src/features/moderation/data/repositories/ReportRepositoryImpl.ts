import type { ListStore } from '../../../../core/storage/ListStore'
import type { Report } from '../../domain/entities/Report'
import type { ReportRepository } from '../../domain/repositories/ReportRepository'

// Reads and writes go through a ListStore: Firestore on the site, memory in
// the tests
export class ReportRepositoryImpl implements ReportRepository {
  readonly #store: ListStore<Report>

  constructor(store: ListStore<Report>) {
    this.#store = store
  }

  addReport(userId: string, report: Report): Promise<void> {
    return this.#store.update(userId, (reports) => [...reports, report])
  }
}
