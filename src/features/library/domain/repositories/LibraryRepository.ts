import type { Result } from '../../../../core/utils/result'
import type { LibraryEntry } from '../entities/LibraryEntry'
import type {
  PublicChapter,
  PublicCourse,
  PublicDefinition,
  PublicFlashcard,
} from '../entities/PublicContent'

// Offline, unreachable, or no longer shared
export type LibraryError = 'FAILED'
export type LibraryResultOf<T> = Result<T, LibraryError>

// What the other users shared
export interface LibraryRepository {
  // Entries whose keywords contain every token (see searchTokens), without
  // those of the signed-in user
  search(userId: string, tokens: readonly string[]): Promise<LibraryResultOf<LibraryEntry[]>>
  // Every entry shared by one user, to show their page
  getAuthorEntries(ownerId: string): Promise<LibraryResultOf<LibraryEntry[]>>
  getCourse(courseId: string): Promise<LibraryResultOf<PublicCourse>>
  getChapter(chapterId: string): Promise<LibraryResultOf<PublicChapter>>
  getDefinition(definitionId: string): Promise<LibraryResultOf<PublicDefinition>>
  getFlashcard(flashcardId: string): Promise<LibraryResultOf<PublicFlashcard>>
}
