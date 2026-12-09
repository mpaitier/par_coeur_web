// Schools typed by all the users, suggested in the school field
export interface SchoolRepository {
  observeSchools(listener: (schools: readonly string[]) => void): () => void

  // An existing school keeps its first spelling
  addSchool(name: string): void
}
