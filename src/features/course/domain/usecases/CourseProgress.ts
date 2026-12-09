import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Definition } from '../../../definition/domain/entities/Definition'
import { isLearned, type LearningProgress } from '../../../learning/domain/entities/LearningLevel'

// Learned definitions out of the total for each course, all chapters
// together. Courses without any definition are absent. Same as
// GetCoursesProgressUseCase.kt.
export function coursesProgress(
  chapters: readonly Chapter[],
  definitions: readonly Definition[],
): ReadonlyMap<string, LearningProgress> {
  const courseOfChapter = new Map(chapters.map((it) => [it.id, it.courseId]))
  const progress = new Map<string, LearningProgress>()
  for (const definition of definitions) {
    const courseId = courseOfChapter.get(definition.chapterId)
    if (courseId === undefined) continue
    const current = progress.get(courseId) ?? { learned: 0, total: 0 }
    progress.set(courseId, {
      learned: current.learned + (isLearned(definition.level) ? 1 : 0),
      total: current.total + 1,
    })
  }
  return progress
}
