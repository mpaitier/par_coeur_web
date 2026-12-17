import type { FlashcardSort } from '../../../flashcard/domain/entities/FlashcardSort'
import type { FabId, FabPosition } from '../entities/FabPosition'
import type { ThemeMode } from '../entities/ThemeMode'

// Settings of this browser, like the DataStore of the phone
export interface SettingsRepository {
  getThemeMode(): ThemeMode
  setThemeMode(mode: ThemeMode): void
  getFabPosition(id: FabId): FabPosition
  setFabPosition(id: FabId, position: FabPosition): void
  // Order of the flashcards in a chapter, the same for every chapter
  getFlashcardSort(): FlashcardSort
  setFlashcardSort(sort: FlashcardSort): void
  // Teacher groups folded in the list of the chapters of a course (empty id:
  // the chapters without a teacher). The site only.
  getFoldedTeacherGroups(courseId: string): ReadonlySet<string>
  setFoldedTeacherGroups(courseId: string, teacherIds: ReadonlySet<string>): void
}
