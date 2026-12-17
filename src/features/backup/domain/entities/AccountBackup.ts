import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import type { Deadline } from '../../../deadline/domain/entities/Deadline'
import type { NewDefinition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { StudyYear } from '../../../year/domain/entities/StudyYear'

// Everything the user wrote, at one moment: what an export saves and an import
// recreates. The profile is only kept for information. Same as AccountBackup.kt.
//
// imageFiles is only filled when a ZIP is read: for the url of a stored
// image, its file taken from the ZIP, to send it again.
//
// Like on Android, the definitions of a backup have no creation time: the
// imported ones get the time of the import, in the order of the file.
export interface AccountBackup {
  readonly exportedAt: number
  readonly username: string
  readonly school: string
  readonly promo: string
  readonly years: readonly StudyYear[]
  readonly courses: readonly Course[]
  readonly chapters: readonly Chapter[]
  readonly definitions: readonly NewDefinition[]
  readonly flashcards: readonly Flashcard[]
  readonly deadlines: readonly Deadline[]
  readonly imageFiles: ReadonlyMap<string, Blob>
}

// What an import added. The stored images of the backup are sent again
// (uploadedImages) while the limit allows it, the others are kept as links to
// their former address (linkedImages).
export interface ImportSummary {
  readonly years: number
  readonly courses: number
  readonly chapters: number
  readonly definitions: number
  readonly flashcards: number
  readonly deadlines: number
  readonly uploadedImages: number
  readonly linkedImages: number
}

// JSON: every piece of data, to import again. ZIP: the same JSON, plus a
// folder per year and period, course and chapter with readable files and the
// uploaded images.
export type BackupFormat = 'JSON' | 'ZIP'

// Names of the folders of the ZIP: one per year and period ("L1 · S1", by
// placeKey), and one for the courses without a year. Computed by the screen,
// which knows the labels.
export interface BackupFolderNames {
  readonly places: ReadonlyMap<string, string>
  readonly unplaced: string
}

export const placeKey = (yearId: string, period: number): string => `${yearId}|${period}`

// NOT_A_BACKUP: not a file of the app, or a damaged one. NEWER_VERSION: made
// by a newer version, to update first. FILE: the file could not be read.
// NETWORK: an image of the ZIP could not be downloaded.
export type BackupError = 'NOT_A_BACKUP' | 'NEWER_VERSION' | 'FILE' | 'NETWORK'

export class BackupException extends Error {
  readonly error: BackupError

  constructor(error: BackupError, options?: ErrorOptions) {
    super(error, options)
    this.error = error
  }
}

export const backupErrorOf = (error: unknown): BackupError =>
  error instanceof BackupException ? error.error : 'FILE'
