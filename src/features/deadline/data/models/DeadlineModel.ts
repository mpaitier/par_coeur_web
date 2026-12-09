import type { DocumentData } from 'firebase/firestore'
import { intListField, textField, textListField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import type { Deadline } from '../../domain/entities/Deadline'

// Firestore collection "deadlines", same fields as DeadlineModel.kt
export const deadlineMapping: FirestoreMapping<Deadline> = {
  idOf: (deadline) => deadline.id,
  read: (id: string, data: DocumentData): Deadline => ({
    id,
    courseId: textField(data.courseId),
    title: textField(data.title),
    date: textField(data.date),
    chapterIds: textListField(data.chapterIds),
    reminderDays: intListField(data.reminderDays, [7]),
  }),
  write: (deadline) => ({
    id: deadline.id,
    courseId: deadline.courseId,
    title: deadline.title,
    date: deadline.date,
    chapterIds: [...deadline.chapterIds],
    reminderDays: [...deadline.reminderDays],
  }),
}
