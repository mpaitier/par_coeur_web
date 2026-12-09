import type { ListStore } from '../../../../core/storage/ListStore'
import { levelNumber, type StudyYear } from '../../domain/entities/StudyYear'
import type { YearChanges, YearRepository } from '../../domain/repositories/YearRepository'

const byLevelThenCreation = (a: StudyYear, b: StudyYear): number =>
  levelNumber(a.level) - levelNumber(b.level) || a.createdAt - b.createdAt

// Reads and writes go through a ListStore: Firestore in the site, memory in tests
export class YearRepositoryImpl implements YearRepository {
  readonly #store: ListStore<StudyYear>

  constructor(store: ListStore<StudyYear>) {
    this.#store = store
  }

  observeYears(userId: string, listener: (years: readonly StudyYear[]) => void): () => void {
    return this.#store.observe(userId, (years) => listener([...years].sort(byLevelThenCreation)))
  }

  async getYears(userId: string): Promise<readonly StudyYear[]> {
    return [...(await this.#store.getAll(userId))].sort(byLevelThenCreation)
  }

  addYear(userId: string, year: StudyYear): Promise<void> {
    return this.#store.update(userId, (years) => [...years, year])
  }

  updateYear(userId: string, id: string, changes: YearChanges): Promise<void> {
    return this.#store.update(userId, (years) =>
      years.map((year) => (year.id === id ? { ...year, ...changes } : year)),
    )
  }

  deleteYear(userId: string, id: string): Promise<void> {
    return this.#store.update(userId, (years) => years.filter((year) => year.id !== id))
  }
}
