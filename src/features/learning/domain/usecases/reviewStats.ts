import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Definition } from '../../../definition/domain/entities/Definition'
import { lastPracticedAt } from '../../../definition/domain/usecases/DefinitionUseCases'
import {
  lastReviewedAt,
  statusOf,
  type Flashcard,
} from '../../../flashcard/domain/entities/Flashcard'
import type { LearningProgress } from '../entities/LearningLevel'
import {
  addTo,
  EMPTY_MASTERY,
  isAllLearned,
  masteryOfLevel,
  type Mastery,
} from '../entities/Mastery'

// What the cards of a chapter or a course show besides the learned
// definitions: the flashcards learned (last result right) out of all of them,
// the most recent review of a definition or a flashcard, and how well both are
// known, together. Same as ReviewStats.kt.
export interface ReviewStats {
  readonly flashcards: LearningProgress
  readonly lastReviewedAt: number | undefined
  readonly mastery: Mastery
}

export const EMPTY_STATS: ReviewStats = {
  flashcards: { learned: 0, total: 0 },
  lastReviewedAt: undefined,
  mastery: EMPTY_MASTERY,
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
      mastery: addTo(current.mastery, masteryOfLevel(definition.level)),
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
      mastery: addTo(current.mastery, statusOf(flashcard)),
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

// Chapters whose definitions and flashcards are all learned, by course. An
// empty chapter does not count: it would keep the course from being complete.
export function learnedChaptersByCourse(
  chapters: readonly Chapter[],
  byChapter: ReadonlyMap<string, ReviewStats>,
): ReadonlyMap<string, LearningProgress> {
  const progress = new Map<string, LearningProgress>()
  for (const chapter of chapters) {
    const stats = byChapter.get(chapter.id)
    if (stats === undefined) continue
    const current = progress.get(chapter.courseId) ?? { learned: 0, total: 0 }
    progress.set(chapter.courseId, {
      learned: current.learned + (isAllLearned(stats.mastery) ? 1 : 0),
      total: current.total + 1,
    })
  }
  return progress
}
