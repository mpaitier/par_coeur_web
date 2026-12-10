import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import {
  chapterNumbers,
  chapterTitle,
  sortChapters,
} from '../../../chapter/domain/usecases/ChapterOrder'
import type { Course } from '../../../course/domain/entities/Course'

export interface ChapterChoice {
  readonly id: string
  readonly label: string
}

// Chapters of a course in the order chosen for it, with their number when
// the course numbers them, to pick the chapters to revise
export function chapterChoices(course: Course, chapters: readonly Chapter[]): ChapterChoice[] {
  const ofCourse = chapters.filter((it) => it.courseId === course.id)
  const numbers = course.numberedChapters ? chapterNumbers(ofCourse) : new Map<string, number>()
  return sortChapters(ofCourse, course.chapterSortOrder).map((chapter) => ({
    id: chapter.id,
    label: chapterTitle(chapter, numbers.get(chapter.id)),
  }))
}
