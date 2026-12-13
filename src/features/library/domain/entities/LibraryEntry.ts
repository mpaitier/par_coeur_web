import type { PeriodType } from '../../../year/domain/entities/PeriodType'
import type { LevelNaming, StudyLevel } from '../../../year/domain/entities/StudyYear'

export const LIBRARY_ITEM_TYPES = ['COURSE', 'CHAPTER', 'DEFINITION', 'FLASHCARD'] as const
export type LibraryItemType = (typeof LIBRARY_ITEM_TYPES)[number]

// One shared course, chapter, definition or flashcard, as the library shows
// and searches it. Same fields as LibraryEntry.kt: courseName and
// chapterTitle place the item (empty for the course or the chapter itself),
// detail is the start of a definition or of an answer, author is the
// username of the user who shared it, ownerId their user id (empty for the
// entries built here, it is only read back from Firestore).
export interface LibraryEntry {
  readonly id: string
  readonly type: LibraryItemType
  readonly itemId: string
  readonly title: string
  readonly courseName: string
  readonly chapterTitle: string
  readonly detail: string
  readonly teachers: readonly string[]
  readonly school: string
  readonly promo: string
  readonly author: string
  readonly ownerId: string
  // Year and period of the course as the author placed it; level is null
  // when the course has no year
  readonly level: StudyLevel | null
  readonly naming: LevelNaming
  readonly periodType: PeriodType | null
  readonly period: number
  // Words of the fields above and their beginnings, for the search
  readonly keywords: readonly string[]
}
