import type { ProfileRepository } from '../../../account/domain/repositories/ProfileRepository'
import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import type { CourseRepository } from '../../../course/domain/repositories/CourseRepository'
import type { DeadlineRepository } from '../../../deadline/domain/repositories/DeadlineRepository'
import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import type { YearRepository } from '../../../year/domain/repositories/YearRepository'
import type { Profile } from '../../../account/domain/entities/Profile'
import type { AccountBackup, BackupFolderNames, BackupFormat } from '../entities/AccountBackup'
import type { BackupRepository } from '../repositories/BackupRepository'

export interface BackupSources {
  readonly years: YearRepository
  readonly courses: CourseRepository
  readonly chapters: ChapterRepository
  readonly definitions: DefinitionRepository
  readonly flashcards: FlashcardRepository
  readonly deadlines: DeadlineRepository
  readonly profile: ProfileRepository
}

// The first profile given by the repository
const profileOnce = (repository: ProfileRepository, userId: string): Promise<Profile> =>
  new Promise((resolve) => {
    let stop: (() => void) | null = null
    let done = false
    stop = repository.observeProfile(userId, (profile) => {
      if (done) return
      done = true
      resolve(profile)
      stop?.()
    })
    if (done) stop()
  })

// Reads every piece of data of the user once, like BuildBackupUseCase.kt. The
// repositories wait for their collection to be loaded: an export started right
// after the sign in does not save empty lists.
export class BuildBackupUseCase {
  readonly #sources: BackupSources
  readonly #clock: () => number

  constructor(sources: BackupSources, clock: () => number = Date.now) {
    this.#sources = sources
    this.#clock = clock
  }

  async execute(userId: string): Promise<AccountBackup> {
    const s = this.#sources
    const [profile, years, courses, chapters, definitions, flashcards, deadlines] =
      await Promise.all([
        profileOnce(s.profile, userId),
        s.years.getYears(userId),
        s.courses.getCourses(userId),
        s.chapters.getChapters(userId),
        s.definitions.getDefinitions(userId),
        s.flashcards.getFlashcards(userId),
        s.deadlines.getDeadlines(userId),
      ])
    return {
      exportedAt: this.#clock(),
      username: profile.username,
      school: profile.school,
      promo: profile.promo,
      years,
      courses,
      chapters,
      definitions,
      flashcards,
      deadlines,
      imageFiles: new Map(),
    }
  }
}

// Builds the backup and writes it in the chosen format, like
// ExportBackupUseCase.kt. Gives back the file to download.
export class ExportBackupUseCase {
  readonly #build: BuildBackupUseCase
  readonly #repository: BackupRepository

  constructor(build: BuildBackupUseCase, repository: BackupRepository) {
    this.#build = build
    this.#repository = repository
  }

  async execute(userId: string, format: BackupFormat, folders: BackupFolderNames): Promise<Blob> {
    const backup = await this.#build.execute(userId)
    return format === 'JSON'
      ? this.#repository.writeJson(backup)
      : this.#repository.writeZip(backup, folders)
  }
}

// "par-coeur-2027-01-15.json", the name of the export of the app
export function backupFileName(format: BackupFormat, now: Date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, '0')
  const day = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
  return `par-coeur-${day}.${format === 'JSON' ? 'json' : 'zip'}`
}
