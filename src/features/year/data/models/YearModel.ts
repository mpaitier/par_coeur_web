import type { DocumentData } from 'firebase/firestore'
import { enumField, intField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { PERIOD_TYPES } from '../../domain/entities/PeriodType'
import {
  DEFAULT_YEAR_COLOR,
  LEVEL_NAMINGS,
  STUDY_LEVELS,
  type StudyYear,
} from '../../domain/entities/StudyYear'

// Firestore collection "years", private to its owner, same fields as
// YearModel.kt. Enums are stored as text; an unknown value falls back to the
// first one, like YearMapper.kt.
export const yearMapping: FirestoreMapping<StudyYear> = {
  idOf: (year) => year.id,
  read: (id: string, data: DocumentData): StudyYear => ({
    id,
    level: enumField(data.level, STUDY_LEVELS),
    naming: enumField(data.naming, LEVEL_NAMINGS),
    color: intField(data.color, DEFAULT_YEAR_COLOR),
    periodType: enumField(data.periodType, PERIOD_TYPES),
    createdAt: intField(data.createdAt),
  }),
  write: (year) => ({
    id: year.id,
    level: year.level,
    naming: year.naming,
    color: year.color,
    periodType: year.periodType,
    createdAt: year.createdAt,
  }),
}
