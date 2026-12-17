import type { Definition } from '../../../definition/domain/entities/Definition'
import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { ExerciseFilter } from '../entities/ExerciseFilter'
import type { ExerciseOrder, ExerciseSeries } from '../entities/ExerciseSeries'
import { afterExercise, levelIndex, type LearningLevel } from '../entities/LearningLevel'
import { inExerciseOrder } from './exerciseOrdering'
import type { RandomSource } from './random'

// Records the result of an exercise: the level moves up if it was passed, and
// the exercise time is added to the history either way. Returns the new
// level. Same as ReviewDefinitionUseCase.kt.
export class ReviewDefinitionUseCase {
  readonly #repository: DefinitionRepository
  readonly #clock: () => number

  constructor(repository: DefinitionRepository, clock: () => number = Date.now) {
    this.#repository = repository
    this.#clock = clock
  }

  async execute(userId: string, definition: Definition, passed: boolean): Promise<LearningLevel> {
    const level = afterExercise(definition.level, passed)
    await this.#repository.recordExercise(userId, definition.id, level, this.#clock())
    return level
  }
}

// Draws the definitions of a series among those the filter keeps: one at
// random, or all of them in a random, creation or alphabetical order. Each one
// is then practiced at its own next step. Same as
// PickExerciseDefinitionsUseCase.kt.
export class PickExerciseDefinitionsUseCase {
  readonly #random: RandomSource

  constructor(random: RandomSource = Math.random) {
    this.#random = random
  }

  pick(
    definitions: readonly Definition[],
    filter: ExerciseFilter,
    series: ExerciseSeries,
  ): string[] {
    return series.kind === 'ONE'
      ? this.one(definitions, filter)
      : this.all(definitions, filter, series.order)
  }

  one(definitions: readonly Definition[], filter: ExerciseFilter): string[] {
    const kept = this.#kept(definitions, filter)
    const picked = kept[Math.floor(this.#random() * kept.length)]
    return picked ? [picked.id] : []
  }

  all(
    definitions: readonly Definition[],
    filter: ExerciseFilter,
    order: ExerciseOrder = 'RANDOM',
  ): string[] {
    return inExerciseOrder(
      this.#kept(definitions, filter),
      order,
      this.#random,
      (it) => it.createdAt,
      (it) => it.term,
    ).map((it) => it.id)
  }

  count(definitions: readonly Definition[], filter: ExerciseFilter): number {
    return this.#kept(definitions, filter).length
  }

  #kept(definitions: readonly Definition[], filter: ExerciseFilter): Definition[] {
    const from = levelIndex(filter.from)
    const to = levelIndex(filter.to)
    return definitions.filter((it) => {
      const level = levelIndex(it.level)
      return (
        level >= from &&
        level <= to &&
        (filter.chapterIds === null || filter.chapterIds.has(it.chapterId))
      )
    })
  }
}
