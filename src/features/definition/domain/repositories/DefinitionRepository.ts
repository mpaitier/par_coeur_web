import type { Definition } from '../entities/Definition'

export interface DefinitionRepository {
  observeDefinitions(
    userId: string,
    listener: (definitions: readonly Definition[]) => void,
  ): () => void
  getDefinitions(userId: string): Promise<readonly Definition[]>
  // Deletes the texts and their progress
  deleteDefinitions(userId: string, ids: ReadonlySet<string>): Promise<void>
}
