import type { DocumentData } from 'firebase/firestore'
import {
  booleanField,
  enumField,
  intField,
  textField,
} from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { visibilityOf } from '../../../../core/firebase/visibility'
import {
  CHAPTER_SORT_ORDERS,
  DEFAULT_COURSE_COLOR,
  type Course,
  type Teacher,
} from '../../domain/entities/Course'

const readTeachers = (value: unknown): Teacher[] =>
  Array.isArray(value)
    ? value.flatMap((teacher: unknown) => {
        if (typeof teacher !== 'object' || teacher === null) return []
        const { id, name } = teacher as Record<string, unknown>
        return typeof id === 'string' && typeof name === 'string' ? [{ id, name }] : []
      })
    : []

// Firestore collection "courses", same fields as CourseModel.kt. visibility
// is the copy of isPublic read by the Firestore rules.
export const courseMapping: FirestoreMapping<Course> = {
  idOf: (course) => course.id,
  read: (id: string, data: DocumentData): Course => ({
    id,
    name: textField(data.name),
    color: intField(data.color, DEFAULT_COURSE_COLOR),
    numberedChapters: booleanField(data.numberedChapters),
    chapterSortOrder: enumField(data.chapterSortOrder, CHAPTER_SORT_ORDERS),
    teachers: readTeachers(data.teachers),
    isPublic: booleanField(data.isPublic),
    sourceId: textField(data.sourceId),
    yearId: textField(data.yearId),
    period: intField(data.period),
  }),
  write: (course) => ({
    id: course.id,
    name: course.name,
    color: course.color,
    numberedChapters: course.numberedChapters,
    chapterSortOrder: course.chapterSortOrder,
    teachers: course.teachers.map(({ id, name }) => ({ id, name })),
    isPublic: course.isPublic,
    visibility: visibilityOf(course.isPublic),
    sourceId: course.sourceId,
    yearId: course.yearId,
    period: course.period,
  }),
}
