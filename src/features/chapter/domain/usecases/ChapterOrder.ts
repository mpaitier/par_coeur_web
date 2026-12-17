import type { ChapterSortOrder } from '../../../course/domain/entities/Course'
import type { Definition } from '../../../definition/domain/entities/Definition'
import { isLearned, type LearningProgress } from '../../../learning/domain/entities/LearningLevel'
import type { Chapter } from '../entities/Chapter'

const collator = new Intl.Collator('fr')

// Orders the chapters of a course. Ties are broken by position, so the
// result is stable. Same as SortChaptersUseCase.kt.
export function sortChapters(chapters: readonly Chapter[], order: ChapterSortOrder): Chapter[] {
  const sorted = [...chapters]
  switch (order) {
    case 'CREATION':
      return sorted.sort((a, b) => a.createdAt - b.createdAt || a.position - b.position)
    case 'ALPHABETICAL':
      return sorted.sort((a, b) => collator.compare(a.title, b.title) || a.position - b.position)
    case 'NUMBER':
      return sorted.sort((a, b) => a.position - b.position)
  }
}

// Number shown before each chapter title: its rank by position, starting at
// 1. Positions can have gaps after a deletion, the numbers never do.
export function chapterNumbers(chapters: readonly Chapter[]): ReadonlyMap<string, number> {
  return new Map(sortChapters(chapters, 'NUMBER').map((chapter, index) => [chapter.id, index + 1]))
}

// Learned definitions out of the total for each chapter. Chapters without
// any definition are absent.
export function chaptersProgress(
  definitions: readonly Definition[],
): ReadonlyMap<string, LearningProgress> {
  const progress = new Map<string, LearningProgress>()
  for (const definition of definitions) {
    const current = progress.get(definition.chapterId) ?? { learned: 0, total: 0 }
    progress.set(definition.chapterId, {
      learned: current.learned + (isLearned(definition.level) ? 1 : 0),
      total: current.total + 1,
    })
  }
  return progress
}

// "3. Title" when the chapter has a number, "Title" otherwise
export const chapterTitle = (chapter: Chapter, number: number | undefined): string =>
  number === undefined ? chapter.title : `${number}. ${chapter.title}`

// Moves the chapter one step up (-1) or down (+1) in an order being built
export function moveInOrder(ids: readonly string[], id: string, offset: -1 | 1): string[] {
  const list = [...ids]
  const from = list.indexOf(id)
  const to = from + offset
  if (from === -1 || to < 0 || to >= list.length) return list
  list.splice(to, 0, ...list.splice(from, 1))
  return list
}

// The chapters of one teacher, or those without a teacher (teacherId empty)
export interface TeacherGroup<T> {
  readonly teacherId: string
  readonly name: string
  readonly items: readonly T[]
}

// Groups the chapters of a course by teacher, in the order of the teachers of
// the course, then the chapters without a teacher. A chapter with several
// teachers is in each of their groups, and its order is kept in every group.
// Teachers no longer in the course do not count, and empty groups are left
// out. null when no chapter has a teacher of the course: there is nothing to
// group.
export function groupByTeacher<T>(
  items: readonly T[],
  teachers: readonly { readonly id: string; readonly name: string }[],
  teacherIdsOf: (item: T) => readonly string[],
): TeacherGroup<T>[] | null {
  const known = new Set(teachers.map((it) => it.id))
  const groups = teachers.map((teacher) => ({
    teacherId: teacher.id,
    name: teacher.name,
    items: items.filter((item) => teacherIdsOf(item).includes(teacher.id)),
  }))
  const withoutTeacher = items.filter((item) => !teacherIdsOf(item).some((id) => known.has(id)))
  if (withoutTeacher.length === items.length) return null
  return [
    ...groups.filter((it) => it.items.length > 0),
    ...(withoutTeacher.length > 0
      ? [{ teacherId: '', name: 'Sans prof', items: withoutTeacher }]
      : []),
  ]
}
