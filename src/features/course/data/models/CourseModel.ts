import type { DocumentData } from 'firebase/firestore'
import { intField, textField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import type { Course } from '../../domain/entities/Course'

// Firestore collection "courses", same fields as CourseModel.kt. Only some of
// them are read for now: FirestoreListStore writes the others back unchanged.
const DEFAULT_COLOR = -12627531 // 0xFF3F51B5, Course.DEFAULT_COLOR on Android

export const courseMapping: FirestoreMapping<Course> = {
  idOf: (course) => course.id,
  read: (id: string, data: DocumentData): Course => ({
    id,
    name: textField(data.name),
    color: intField(data.color, DEFAULT_COLOR),
    yearId: textField(data.yearId),
    period: intField(data.period),
  }),
  write: (course) => ({
    id: course.id,
    name: course.name,
    color: course.color,
    yearId: course.yearId,
    period: course.period,
  }),
}
