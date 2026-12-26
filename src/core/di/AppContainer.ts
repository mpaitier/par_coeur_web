import { createContext, useContext } from 'react'
import type { ProfileRepository } from '../../features/account/domain/repositories/ProfileRepository'
import type { UserDataRepository } from '../../features/account/domain/repositories/UserDataRepository'
import type { SchoolRepository } from '../../features/account/domain/repositories/SchoolRepository'
import type { AuthRepository } from '../../features/auth/domain/repositories/AuthRepository'
import type { BackupRepository } from '../../features/backup/domain/repositories/BackupRepository'
import type { ChapterRepository } from '../../features/chapter/domain/repositories/ChapterRepository'
import type { RecentColorRepository } from '../../features/color/domain/repositories/RecentColorRepository'
import type { CourseRepository } from '../../features/course/domain/repositories/CourseRepository'
import type { DeadlineRepository } from '../../features/deadline/domain/repositories/DeadlineRepository'
import type { AndroidAppRepository } from '../../features/download/domain/repositories/AndroidAppRepository'
import type { DefinitionRepository } from '../../features/definition/domain/repositories/DefinitionRepository'
import type { FeedbackRepository } from '../../features/feedback/domain/repositories/FeedbackRepository'
import type { FlashcardRepository } from '../../features/flashcard/domain/repositories/FlashcardRepository'
import type { ImageCleanupDateRepository } from '../../features/image/domain/repositories/ImageCleanupDateRepository'
import type { ImageRepository } from '../../features/image/domain/repositories/ImageRepository'
import type { ImageUsageRepository } from '../../features/image/domain/repositories/ImageUsageRepository'
import type { LibraryEntryRepository } from '../../features/library/domain/repositories/LibraryEntryRepository'
import type { FollowRepository } from '../../features/library/domain/repositories/FollowRepository'
import type { LibraryRepository } from '../../features/library/domain/repositories/LibraryRepository'
import type { BlockRepository } from '../../features/moderation/domain/repositories/BlockRepository'
import type { ReportRepository } from '../../features/moderation/domain/repositories/ReportRepository'
import type { TermsRepository } from '../../features/moderation/domain/repositories/TermsRepository'
import type { SettingsRepository } from '../../features/settings/domain/repositories/SettingsRepository'
import type { TransferRepository } from '../../features/transfer/domain/repositories/TransferRepository'
import type { LastPlaceRepository } from '../../features/year/domain/repositories/LastPlaceRepository'
import type { YearRepository } from '../../features/year/domain/repositories/YearRepository'

// Repositories shared by the whole app, like AppContainer.kt on Android.
// Given through a React context so the tests can pass fakes instead of
// Firebase.
export interface AppContainer {
  readonly authRepository: AuthRepository
  readonly profileRepository: ProfileRepository
  readonly schoolRepository: SchoolRepository
  // Version of the terms of use accepted, a field of the profile document
  readonly termsRepository: TermsRepository
  readonly userDataRepository: UserDataRepository
  readonly yearRepository: YearRepository
  readonly courseRepository: CourseRepository
  readonly chapterRepository: ChapterRepository
  readonly definitionRepository: DefinitionRepository
  readonly flashcardRepository: FlashcardRepository
  readonly deadlineRepository: DeadlineRepository
  // Images of the definitions and flashcards in Firebase Storage
  readonly imageRepository: ImageRepository
  // Images sent this week, two fields of the profile document
  readonly imageUsageRepository: ImageUsageRepository
  // Last clean-up of the unused images from this browser
  readonly imageCleanupDateRepository: ImageCleanupDateRepository
  readonly libraryEntryRepository: LibraryEntryRepository
  // What the other users shared
  readonly libraryRepository: LibraryRepository
  // Users followed, to find their page again
  readonly followRepository: FollowRepository
  // Library items and authors reported, reviewed from the Firebase console
  readonly reportRepository: ReportRepository
  // Authors the user blocked, hidden from the library
  readonly blockRepository: BlockRepository
  // Backup files of the account, made and read in the browser
  readonly backupRepository: BackupRepository
  // Lists of terms imported into a chapter or exported, read and made in
  // the browser
  readonly transferRepository: TransferRepository
  // Bug reports and ideas sent from the help tab
  readonly feedbackRepository: FeedbackRepository
  readonly lastPlaceRepository: LastPlaceRepository
  readonly recentColorRepository: RecentColorRepository
  readonly settingsRepository: SettingsRepository
  // Latest version of the Android app, linked from the menu
  readonly androidAppRepository: AndroidAppRepository
}

export const AppContainerContext = createContext<AppContainer | null>(null)

export function useAppContainer(): AppContainer {
  const container = useContext(AppContainerContext)
  if (!container) throw new Error('useAppContainer must be used inside <AppContainerContext>')
  return container
}
