import type { AuthResult } from '../../../auth/domain/repositories/AuthRepository'

// Everything stored for a user: years, courses, chapters, definitions,
// flashcards, progress, deadlines, library entries, username and profile
export interface UserDataRepository {
  // Needs the network: refused offline rather than left half done
  deleteAllData(userId: string): Promise<AuthResult<void>>
}
