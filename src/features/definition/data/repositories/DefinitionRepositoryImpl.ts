import type { ListStore } from '../../../../core/storage/ListStore'
import type { Definition } from '../../domain/entities/Definition'
import type { DefinitionRepository } from '../../domain/repositories/DefinitionRepository'
import type { DefinitionProgress, DefinitionText } from '../models/DefinitionModels'

function join(
  texts: readonly DefinitionText[],
  progress: readonly DefinitionProgress[],
): Definition[] {
  const progressById = new Map(progress.map((it) => [it.definitionId, it]))
  return texts.map((text) => {
    const own = progressById.get(text.id)
    return {
      ...text,
      level: own?.level ?? 'NOT_STARTED',
      practiceDates: own?.practiceDates ?? [],
    }
  })
}

// Puts the two collections back together, like DefinitionWithProgressDataSource.kt
export class DefinitionRepositoryImpl implements DefinitionRepository {
  readonly #texts: ListStore<DefinitionText>
  readonly #progress: ListStore<DefinitionProgress>

  constructor(texts: ListStore<DefinitionText>, progress: ListStore<DefinitionProgress>) {
    this.#texts = texts
    this.#progress = progress
  }

  observeDefinitions(
    userId: string,
    listener: (definitions: readonly Definition[]) => void,
  ): () => void {
    let texts: readonly DefinitionText[] | null = null
    let progress: readonly DefinitionProgress[] | null = null
    const emit = () => {
      if (texts !== null && progress !== null) listener(join(texts, progress))
    }
    const stopTexts = this.#texts.observe(userId, (items) => {
      texts = items
      emit()
    })
    const stopProgress = this.#progress.observe(userId, (items) => {
      progress = items
      emit()
    })
    return () => {
      stopTexts()
      stopProgress()
    }
  }

  async getDefinitions(userId: string): Promise<readonly Definition[]> {
    const [texts, progress] = await Promise.all([
      this.#texts.getAll(userId),
      this.#progress.getAll(userId),
    ])
    return join(texts, progress)
  }

  async deleteDefinitions(userId: string, ids: ReadonlySet<string>): Promise<void> {
    if (ids.size === 0) return
    await this.#texts.update(userId, (texts) => texts.filter((it) => !ids.has(it.id)))
    await this.#progress.update(userId, (progress) =>
      progress.filter((it) => !ids.has(it.definitionId)),
    )
  }
}
