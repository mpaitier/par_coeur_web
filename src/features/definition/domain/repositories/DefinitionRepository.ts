import type { VisibilityChange } from '../../../../core/utils/visibility'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import type { LearningLevel } from '../../../learning/domain/entities/LearningLevel'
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
  // Adds many definitions at once (an import), with their progress: a
  // progress document only for those with a level or exercises
  addDefinitions(userId: string, definitions: readonly Definition[]): Promise<void>
  // Changes the term and the content, and the images when given; the
  // progress is kept
  updateDefinition(
    userId: string,
    id: string,
    term: string,
    content: string,
    images?: readonly ElementImage[],
  ): Promise<void>
  // Result of an exercise: new level, and the exercise time added to the
  // history. Creates the progress document on the first exercise.
  recordExercise(
    userId: string,
    id: string,
    level: LearningLevel,
    practicedAt: number,
  ): Promise<void>
  updateVisibility(userId: string, changes: readonly VisibilityChange[]): Promise<void>
  // Deletes the texts and their progress
  deleteDefinitions(userId: string, ids: ReadonlySet<string>): Promise<void>
}
