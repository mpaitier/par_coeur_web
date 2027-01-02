import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import { hasProgress } from '../../../definition/domain/usecases/DefinitionUseCases'

// Starts the learning over: first level and empty history. The text of the
// definitions and the flashcards do not change. Same as ResetLearningUseCase.kt.
export class ResetLearningUseCase {
  readonly #repository: DefinitionRepository

  constructor(repository: DefinitionRepository) {
    this.#repository = repository
  }

  definition(userId: string, definitionId: string): Promise<void> {
    return this.#repository.resetProgress(userId, new Set([definitionId]))
  }

  // Every definition of the chapter
  async chapter(userId: string, chapterId: string): Promise<void> {
    const definitions = await this.#repository.getDefinitions(userId)
    const started = definitions.filter((it) => it.chapterId === chapterId && hasProgress(it))
    if (started.length === 0) return
    await this.#repository.resetProgress(userId, new Set(started.map((it) => it.id)))
  }
}
