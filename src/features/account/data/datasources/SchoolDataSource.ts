export interface SchoolDataSource {
  observeSchools(listener: (schools: readonly string[]) => void): () => void
  add(name: string): void
}
