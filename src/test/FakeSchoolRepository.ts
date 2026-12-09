import type { SchoolRepository } from '../features/account/domain/repositories/SchoolRepository'

export class FakeSchoolRepository implements SchoolRepository {
  readonly schools: string[]
  readonly #listeners = new Set<(schools: readonly string[]) => void>()

  constructor(schools: string[] = []) {
    this.schools = [...schools]
  }

  observeSchools(listener: (schools: readonly string[]) => void): () => void {
    this.#listeners.add(listener)
    listener([...this.schools])
    return () => this.#listeners.delete(listener)
  }

  addSchool(name: string): void {
    if (this.schools.includes(name)) return
    this.schools.push(name)
    for (const listener of this.#listeners) listener([...this.schools])
  }
}
