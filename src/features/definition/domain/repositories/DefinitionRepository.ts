import type { Definition } from '../entities/Definition'

export interface DefinitionRepository {
  // Definitions of every chapter, with the progress of the user
  observeDefinitions(
    userId: string,
    listener: (definitions: readonly Definition[]) => void,
  ): () => void
  getDefinitions(userId: string): Promise<readonly Definition[]>
  // A new definition has no progress document until its first exercise
  addDefinition(userId: string, definition: Definition): Promise<void>
  // Changes the term and the content; the progress is kept
  updateDefinition(userId: string, id: string, term: string, content: string): Promise<void>
  // Deletes the texts and their progress
  deleteDefinitions(userId: string, ids: ReadonlySet<string>): Promise<void>
}
