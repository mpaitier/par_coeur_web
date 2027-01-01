import { applyVisibility, type VisibilityChange } from '../../../../core/utils/visibility'
import type { ListStore } from '../../../../core/storage/ListStore'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import type { LearningLevel } from '../../../learning/domain/entities/LearningLevel'
import type { Definition, NewDefinition } from '../../domain/entities/Definition'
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

// Puts the two collections back together, like DefinitionWithProgressDataSource.kt.
// Like on Android, a progress document only exists once there is progress.
// clock gives the current time in epoch milliseconds; tests replace it to
// control the creation times.
export class DefinitionRepositoryImpl implements DefinitionRepository {
  readonly #texts: ListStore<DefinitionText>
  readonly #progress: ListStore<DefinitionProgress>
  readonly #clock: () => number
  // Last creation time given. An import adds many definitions within the same
  // millisecond: each one gets a later time, so the creation order is the
  // order of the list. Same as DefinitionRepositoryImpl.kt.
  #lastCreatedAt = 0

  constructor(
    texts: ListStore<DefinitionText>,
    progress: ListStore<DefinitionProgress>,
    clock: () => number = Date.now,
  ) {
    this.#texts = texts
    this.#progress = progress
    this.#clock = clock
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

  async addDefinition(userId: string, definition: NewDefinition): Promise<Definition> {
    const created: Definition = { ...definition, createdAt: this.#nextCreationTime() }
    const { level: _level, practiceDates: _dates, ...text } = created
    await this.#texts.update(userId, (texts) => [...texts, text])
    return created
  }

  async addDefinitions(userId: string, definitions: readonly NewDefinition[]): Promise<void> {
    if (definitions.length === 0) return
    const texts = definitions.map(
      ({ level: _level, practiceDates: _dates, ...text }): DefinitionText => ({
        ...text,
        createdAt: this.#nextCreationTime(),
      }),
    )
    const progress = definitions
      .filter((it) => it.level !== 'NOT_STARTED' || it.practiceDates.length > 0)
      .map((it): DefinitionProgress => ({
        definitionId: it.id,
        level: it.level,
        practiceDates: [...it.practiceDates].sort((a, b) => a - b),
      }))
    await this.#texts.update(userId, (items) => [...items, ...texts])
    if (progress.length > 0) {
      await this.#progress.update(userId, (items) => [...items, ...progress])
    }
  }

  updateVisibility(userId: string, changes: readonly VisibilityChange[]): Promise<void> {
    if (changes.length === 0) return Promise.resolve()
    return this.#texts.update(userId, (items) => applyVisibility(items, changes))
  }

  updateDefinition(
    userId: string,
    id: string,
    term: string,
    content: string,
    images?: readonly ElementImage[],
  ): Promise<void> {
    return this.#texts.update(userId, (texts) =>
      texts.map((text) =>
        text.id === id ? { ...text, term, content, images: images ?? text.images } : text,
      ),
    )
  }

  recordExercise(
    userId: string,
    id: string,
    level: LearningLevel,
    practicedAt: number,
  ): Promise<void> {
    return this.#progress.update(userId, (progress) => {
      const current = progress.find((it) => it.definitionId === id)
      const updated: DefinitionProgress = {
        definitionId: id,
        level,
        practiceDates: [...(current?.practiceDates ?? []), practicedAt],
      }
      return current
        ? progress.map((it) => (it.definitionId === id ? updated : it))
        : [...progress, updated]
    })
  }

  // A definition without progress document is not started: removing it is enough
  resetProgress(userId: string, ids: ReadonlySet<string>): Promise<void> {
    return this.#progress.update(userId, (progress) =>
      progress.filter((it) => !ids.has(it.definitionId)),
    )
  }

  async deleteDefinitions(userId: string, ids: ReadonlySet<string>): Promise<void> {
    if (ids.size === 0) return
    await this.#texts.update(userId, (texts) => texts.filter((it) => !ids.has(it.id)))
    await this.#progress.update(userId, (progress) =>
      progress.filter((it) => !ids.has(it.definitionId)),
    )
  }

  #nextCreationTime(): number {
    this.#lastCreatedAt = Math.max(this.#clock(), this.#lastCreatedAt + 1)
    return this.#lastCreatedAt
  }
}
