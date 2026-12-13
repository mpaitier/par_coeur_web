import type { DocumentData } from 'firebase/firestore'
import { OWNER_ID_FIELD } from '../../../../core/firebase/FirestoreListStore'
import { intField, textField, textListField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { PERIOD_TYPES } from '../../../year/domain/entities/PeriodType'
import { LEVEL_NAMINGS, STUDY_LEVELS } from '../../../year/domain/entities/StudyYear'
import { LIBRARY_ITEM_TYPES, type LibraryEntry } from '../../domain/entities/LibraryEntry'

const oneOf = <T extends string>(values: readonly T[], value: unknown): T | null =>
  values.find((it) => it === value) ?? null

// Collection "library": one document per shared item, readable by every
// signed-in user. Same fields as LibraryEntryModel.kt; the enums are stored
// as their names, an empty text when there is no year. null for a type this
// version does not know. The ownerId is read for the reports and the blocks,
// never written here: the store adds it to every document.
export const libraryEntryMapping: FirestoreMapping<LibraryEntry> = {
  idOf: (entry) => entry.id,
  read: (id: string, data: DocumentData): LibraryEntry | null => {
    const type = oneOf(LIBRARY_ITEM_TYPES, data.type)
    if (!type) return null
    return {
      id,
      type,
      itemId: textField(data.itemId),
      title: textField(data.title),
      courseName: textField(data.courseName),
      chapterTitle: textField(data.chapterTitle),
      detail: textField(data.detail),
      teachers: textListField(data.teachers),
      school: textField(data.school),
      promo: textField(data.promo),
      author: textField(data.author),
      ownerId: textField(data[OWNER_ID_FIELD]),
      level: oneOf(STUDY_LEVELS, data.level),
      naming: oneOf(LEVEL_NAMINGS, data.naming) ?? 'DEGREE',
      periodType: oneOf(PERIOD_TYPES, data.periodType),
      period: intField(data.period),
      keywords: textListField(data.keywords),
    }
  },
  write: (entry) => ({
    id: entry.id,
    type: entry.type,
    itemId: entry.itemId,
    title: entry.title,
    courseName: entry.courseName,
    chapterTitle: entry.chapterTitle,
    detail: entry.detail,
    teachers: [...entry.teachers],
    school: entry.school,
    promo: entry.promo,
    author: entry.author,
    level: entry.level ?? '',
    naming: entry.naming,
    periodType: entry.periodType ?? '',
    period: entry.period,
    keywords: [...entry.keywords],
  }),
}
