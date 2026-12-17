import type { DocumentData } from 'firebase/firestore'
import {
  booleanField,
  enumField,
  intField,
  intListField,
  textField,
} from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { VISIBILITY_PUBLIC, visibilityOf } from '../../../../core/firebase/visibility'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import { imagesField, writeImages } from '../../../image/data/models/imageFields'
import {
  LEARNING_LEVELS,
  type LearningLevel,
} from '../../../learning/domain/entities/LearningLevel'

// What can be shared of a definition (collection "definitions"), same fields
// as DefinitionTextModel.kt
export interface DefinitionText {
  readonly id: string
  readonly chapterId: string
  readonly term: string
  readonly content: string
  readonly isPublic: boolean
  readonly isShared: boolean
  readonly sourceId: string
  readonly images: readonly ElementImage[]
  // Epoch milliseconds, 0 for the definitions created before it was recorded
  readonly createdAt: number
}

// Progress of the user on one definition (collection "progress", document id
// = definition id), same fields as ProgressModel.kt
export interface DefinitionProgress {
  readonly definitionId: string
  readonly level: LearningLevel
  readonly practiceDates: readonly number[]
}

export const definitionTextMapping: FirestoreMapping<DefinitionText> = {
  idOf: (text) => text.id,
  read: (id: string, data: DocumentData): DefinitionText => ({
    id,
    chapterId: textField(data.chapterId),
    term: textField(data.term),
    content: textField(data.content),
    isPublic: booleanField(data.isPublic, true),
    isShared: data.visibility === VISIBILITY_PUBLIC,
    sourceId: textField(data.sourceId),
    images: imagesField(data.images),
    createdAt: intField(data.createdAt),
  }),
  write: (text) => ({
    id: text.id,
    chapterId: text.chapterId,
    term: text.term,
    content: text.content,
    isPublic: text.isPublic,
    visibility: visibilityOf(text.isShared),
    sourceId: text.sourceId,
    images: writeImages(text.images),
    createdAt: text.createdAt,
  }),
}

export const definitionProgressMapping: FirestoreMapping<DefinitionProgress> = {
  idOf: (progress) => progress.definitionId,
  read: (id: string, data: DocumentData): DefinitionProgress => ({
    definitionId: id,
    level: enumField(data.level, LEARNING_LEVELS),
    practiceDates: intListField(data.practiceDates),
  }),
  write: (progress) => ({
    definitionId: progress.definitionId,
    level: progress.level,
    practiceDates: [...progress.practiceDates],
  }),
}
