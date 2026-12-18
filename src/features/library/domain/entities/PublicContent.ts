import type { ArgbColor } from '../../../../core/utils/color'
import type { ChapterSortOrder, Teacher } from '../../../course/domain/entities/Course'
import type { ElementImage } from '../../../image/domain/entities/ElementImage'
import type { LibraryEntry } from './LibraryEntry'
import type { FlashcardExtras } from '../../../flashcard/domain/entities/Flashcard'

// What another user shared, read to be copied: only the public parts. No
// progress and no deadlines, they stay with their owner. Each id is the one
// of the original item: the copies keep it as their sourceId. Same as
// PublicContent.kt.

export interface PublicDefinition {
  readonly id: string
  readonly term: string
  readonly content: string
  readonly images: readonly ElementImage[]
}

export interface PublicFlashcard extends FlashcardExtras {
  readonly id: string
  readonly question: string
  readonly answer: string
  readonly images: readonly ElementImage[]
}

// teacherIds point to the teachers of the course the chapter comes from
export interface PublicChapter {
  readonly id: string
  readonly title: string
  readonly position: number
  readonly teacherIds: readonly string[]
  readonly definitions: readonly PublicDefinition[]
  readonly flashcards: readonly PublicFlashcard[]
}

export interface PublicCourse {
  readonly id: string
  readonly name: string
  readonly color: ArgbColor
  readonly numberedChapters: boolean
  readonly chapterSortOrder: ChapterSortOrder
  readonly teachers: readonly Teacher[]
  readonly chapters: readonly PublicChapter[]
}

// Ids of the library items the user already copied, read from the sourceId of
// their courses, chapters, definitions and flashcards
export interface AddedSources {
  readonly courseIds: ReadonlySet<string>
  readonly chapterIds: ReadonlySet<string>
  readonly definitionIds: ReadonlySet<string>
  readonly flashcardIds: ReadonlySet<string>
}

export function isAdded(sources: AddedSources, entry: LibraryEntry): boolean {
  switch (entry.type) {
    case 'COURSE':
      return sources.courseIds.has(entry.itemId)
    case 'CHAPTER':
      return sources.chapterIds.has(entry.itemId)
    case 'DEFINITION':
      return sources.definitionIds.has(entry.itemId)
    case 'FLASHCARD':
      return sources.flashcardIds.has(entry.itemId)
  }
}

// A search result and whether the user already has a copy of it
export interface LibraryResult {
  readonly entry: LibraryEntry
  readonly alreadyAdded: boolean
}

// direct: the item itself matches the search (its title, teachers, author,
// school or promo). related: only the course or the chapter containing it
// matches, like the chapters of "Semi-conducteurs" for a search on "semi".
export interface LibrarySearchResults {
  readonly direct: readonly LibraryResult[]
  readonly related: readonly LibraryResult[]
}
