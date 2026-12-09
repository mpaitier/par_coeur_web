import type { DocumentData } from 'firebase/firestore'
import {
  booleanField,
  intField,
  textField,
  textListField,
} from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { VISIBILITY_PUBLIC, visibilityOf } from '../../../../core/firebase/visibility'
import type { Chapter } from '../../domain/entities/Chapter'

// Firestore collection "chapters", same fields as ChapterModel.kt
export const chapterMapping: FirestoreMapping<Chapter> = {
  idOf: (chapter) => chapter.id,
  read: (id: string, data: DocumentData): Chapter => ({
    id,
    courseId: textField(data.courseId),
    title: textField(data.title),
    position: intField(data.position),
    createdAt: intField(data.createdAt),
    teacherIds: textListField(data.teacherIds),
    isPublic: booleanField(data.isPublic, true),
    isShared: data.visibility === VISIBILITY_PUBLIC,
    sourceId: textField(data.sourceId),
  }),
  write: (chapter) => ({
    id: chapter.id,
    courseId: chapter.courseId,
    title: chapter.title,
    position: chapter.position,
    createdAt: chapter.createdAt,
    teacherIds: [...chapter.teacherIds],
    isPublic: chapter.isPublic,
    visibility: visibilityOf(chapter.isShared),
    sourceId: chapter.sourceId,
  }),
}
