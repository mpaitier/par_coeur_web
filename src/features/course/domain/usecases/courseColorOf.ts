import type { ArgbColor } from '../../../../core/utils/color'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../entities/Course'

// What a screen inside a course knows: the course itself, a chapter, a
// definition or a flashcard, like CourseColorSource on Android
export type CourseColorSource =
  | { readonly kind: 'course'; readonly id: string }
  | { readonly kind: 'chapter'; readonly id: string }
  | { readonly kind: 'definition'; readonly id: string }
  | { readonly kind: 'flashcard'; readonly id: string }

interface Item {
  readonly id: string
  readonly chapterId: string
}

// The color of the course the source belongs to; undefined while unknown,
// or when something on the way no longer exists. Same as GetCourseColorUseCase.kt.
export function courseColorOf(
  source: CourseColorSource,
  courses: readonly Course[],
  chapters: readonly Chapter[],
  definitions: readonly Item[],
  flashcards: readonly Item[],
): ArgbColor | undefined {
  const courseColor = (courseId: string | undefined) =>
    courses.find((it) => it.id === courseId)?.color
  const chapterCourse = (chapterId: string | undefined) =>
    chapters.find((it) => it.id === chapterId)?.courseId
  switch (source.kind) {
    case 'course':
      return courseColor(source.id)
    case 'chapter':
      return courseColor(chapterCourse(source.id))
    case 'definition':
      return courseColor(chapterCourse(definitions.find((it) => it.id === source.id)?.chapterId))
    case 'flashcard':
      return courseColor(chapterCourse(flashcards.find((it) => it.id === source.id)?.chapterId))
  }
}
