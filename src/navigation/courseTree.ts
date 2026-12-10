import {
  chapterNumbers,
  chapterTitle,
  sortChapters,
} from '../features/chapter/domain/usecases/ChapterOrder'
import type { Chapter } from '../features/chapter/domain/entities/Chapter'
import type { Course } from '../features/course/domain/entities/Course'
import { isPeriodOf, periodsOf } from '../features/year/domain/entities/PeriodType'
import type { StudyYear } from '../features/year/domain/entities/StudyYear'
import { periodLabel, yearLabel } from '../features/year/presentation/components/yearLabels'

export interface ChapterNode {
  readonly id: string
  readonly title: string
}

export interface CourseNode {
  readonly id: string
  readonly name: string
  // In the order chosen for the course, numbered when the course numbers them
  readonly chapters: readonly ChapterNode[]
}

export interface PeriodNode {
  readonly period: number
  readonly label: string
  readonly courses: readonly CourseNode[]
}

export interface YearNode {
  readonly id: string
  readonly label: string
  // Every period of the year, even without a course: each one is a screen
  readonly periods: readonly PeriodNode[]
}

export interface CourseTree {
  readonly years: readonly YearNode[]
  // Courses without a year, after the years like on the home screen
  readonly unplaced: readonly CourseNode[]
}

// Years > periods > courses > chapters, for the menu. The years and courses
// keep the order of their repositories (by level, by name).
export function buildCourseTree(
  years: readonly StudyYear[],
  courses: readonly Course[],
  chapters: readonly Chapter[],
): CourseTree {
  const chaptersByCourse = new Map<string, Chapter[]>()
  for (const chapter of chapters) {
    const list = chaptersByCourse.get(chapter.courseId) ?? []
    list.push(chapter)
    chaptersByCourse.set(chapter.courseId, list)
  }
  const courseNode = (course: Course): CourseNode => {
    const own = chaptersByCourse.get(course.id) ?? []
    const numbers = course.numberedChapters ? chapterNumbers(own) : new Map<string, number>()
    return {
      id: course.id,
      name: course.name,
      chapters: sortChapters(own, course.chapterSortOrder).map((chapter) => ({
        id: chapter.id,
        title: chapterTitle(chapter, numbers.get(chapter.id)),
      })),
    }
  }

  return {
    years: years.map((year) => ({
      id: year.id,
      label: yearLabel(year),
      periods: periodsOf(year.periodType).map((period) => ({
        period,
        label: periodLabel(year.periodType, period),
        courses: courses
          .filter(
            (course) =>
              course.yearId === year.id &&
              course.period === period &&
              isPeriodOf(year.periodType, period),
          )
          .map(courseNode),
      })),
    })),
    unplaced: courses.filter((course) => course.yearId === '').map(courseNode),
  }
}

// Keys of the nodes to open so that the given course shows: its year and
// its period. A key is "year:<id>", "period:<yearId>:<period>" or
// "course:<id>".
export function pathToCourse(tree: CourseTree, courseId: string): string[] {
  for (const year of tree.years) {
    for (const period of year.periods) {
      if (period.courses.some((course) => course.id === courseId)) {
        return [`year:${year.id}`, `period:${year.id}:${period.period}`]
      }
    }
  }
  return tree.unplaced.some((course) => course.id === courseId) ? ['unplaced'] : []
}

// The course a screen belongs to, from its address: a course, its deadlines
// or one of its chapters. Null elsewhere.
export function courseOfPath(tree: CourseTree, pathname: string): string | null {
  const [, section, id] = pathname.split('/')
  if (!id) return null
  const key = decodeURIComponent(id)
  if (section === 'courses') return key
  if (section !== 'chapters') return null
  const courses = [
    ...tree.years.flatMap((y) => y.periods.flatMap((p) => p.courses)),
    ...tree.unplaced,
  ]
  return courses.find((course) => course.chapters.some((it) => it.id === key))?.id ?? null
}
