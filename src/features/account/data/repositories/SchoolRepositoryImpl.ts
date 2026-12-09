import type { SchoolRepository } from '../../domain/repositories/SchoolRepository'
import type { SchoolDataSource } from '../datasources/SchoolDataSource'

export class SchoolRepositoryImpl implements SchoolRepository {
  readonly #dataSource: SchoolDataSource

  constructor(dataSource: SchoolDataSource) {
    this.#dataSource = dataSource
  }

  observeSchools(listener: (schools: readonly string[]) => void): () => void {
    return this.#dataSource.observeSchools(listener)
  }

  addSchool(name: string): void {
    this.#dataSource.add(name)
  }
}
