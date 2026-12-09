import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Definition } from '../../../definition/domain/entities/Definition'
import { lastPracticedAt } from '../../../definition/domain/usecases/DefinitionUseCases'
import {
  lastReviewedAt,
  statusOf,
  type Flashcard,
} from '../../../flashcard/domain/entities/Flashcard'
import type { LearningProgress } from '../entities/LearningLevel'

// What the cards of a chapter or a course show besides the learned
// definitions: the flashcards learned (last result right) out of all of them,
// and the most recent review of a definition or a flashcard. Same as
// ReviewStats.kt.
export interface ReviewStats {
  readonly flashcards: LearningProgress
  readonly lastReviewedAt: number | undefined
}

export const EMPTY_STATS: ReviewStats = {
  flashcards: { learned: 0, total: 0 },
  lastReviewedAt: undefined,
}

// keyOf gives where an item counts from its chapter, undefined to leave it out
function build(
  definitions: readonly Definition[],
  flashcards: readonly Flashcard[],
  keyOf: (chapterId: string) => string | undefined,
): Map<string, ReviewStats> {
  const stats = new Map<string, ReviewStats>()
  const get = (key: string) => stats.get(key) ?? EMPTY_STATS
  const later = (a: number | undefined, b: number | undefined) =>
    a === undefined ? b : b === undefined ? a : Math.max(a, b)
  for (const definition of definitions) {
    const key = keyOf(definition.chapterId)
    if (key === undefined) continue
    const current = get(key)
    stats.set(key, {
      ...current,
      lastReviewedAt: later(current.lastReviewedAt, lastPracticedAt(definition)),
    })
  }
  for (const flashcard of flashcards) {
    const key = keyOf(flashcard.chapterId)
    if (key === undefined) continue
    const current = get(key)
    stats.set(key, {
      flashcards: {
        learned: current.flashcards.learned + (statusOf(flashcard) === 'RIGHT' ? 1 : 0),
        total: current.flashcards.total + 1,
      },
      lastReviewedAt: later(current.lastReviewedAt, lastReviewedAt(flashcard)),
    })
  }
  return stats
}

export const reviewStatsByChapter = (
  definitions: readonly Definition[],
  flashcards: readonly Flashcard[],
): ReadonlyMap<string, ReviewStats> => build(definitions, flashcards, (chapterId) => chapterId)

export function reviewStatsByCourse(
  chapters: readonly Chapter[],
  definitions: readonly Definition[],
  flashcards: readonly Flashcard[],
): ReadonlyMap<string, ReviewStats> {
  const courseOf = new Map(chapters.map((it) => [it.id, it.courseId]))
  return build(definitions, flashcards, (chapterId) => courseOf.get(chapterId))
}
