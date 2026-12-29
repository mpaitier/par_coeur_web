import { render } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { App } from '../App'
import { Routes } from '../navigation/routes'
import type { AppContainer } from '../core/di/AppContainer'
import { InMemoryListStore } from '../core/storage/InMemoryListStore'
import type { User } from '../features/auth/domain/entities/User'
import { BrowserBackupRepository } from '../features/backup/data/repositories/BrowserBackupRepository'
import { BrowserTransferRepository } from '../features/transfer/data/repositories/BrowserTransferRepository'
import { ChapterRepositoryImpl } from '../features/chapter/data/repositories/ChapterRepositoryImpl'
import type { Chapter } from '../features/chapter/domain/entities/Chapter'
import { LocalStorageRecentColorRepository } from '../features/color/data/repositories/LocalStorageRecentColorRepository'
import { CourseRepositoryImpl } from '../features/course/data/repositories/CourseRepositoryImpl'
import type { Course } from '../features/course/domain/entities/Course'
import { DeadlineRepositoryImpl } from '../features/deadline/data/repositories/DeadlineRepositoryImpl'
import type { Deadline } from '../features/deadline/domain/entities/Deadline'
import type {
  DefinitionProgress,
  DefinitionText,
} from '../features/definition/data/models/DefinitionModels'
import { DefinitionRepositoryImpl } from '../features/definition/data/repositories/DefinitionRepositoryImpl'
import type {
  FlashcardProgress,
  FlashcardText,
} from '../features/flashcard/data/models/FlashcardModels'
import { FlashcardRepositoryImpl } from '../features/flashcard/data/repositories/FlashcardRepositoryImpl'
import { LocalStorageImageCleanupDateRepository } from '../features/image/data/repositories/LocalStorageImageCleanupDateRepository'
import type { LibraryEntry } from '../features/library/domain/entities/LibraryEntry'
import { LibraryEntryRepositoryImpl } from '../features/library/data/repositories/LibraryEntryRepositoryImpl'
import { LocalStorageLastPlaceRepository } from '../features/year/data/repositories/LocalStorageLastPlaceRepository'
import { YearRepositoryImpl } from '../features/year/data/repositories/YearRepositoryImpl'
import type { StudyYear } from '../features/year/domain/entities/StudyYear'
import { FakeAndroidAppRepository } from './FakeAndroidAppRepository'
import { FakeAuthRepository } from './FakeAuthRepository'
import { FakeProfileRepository } from './FakeProfileRepository'
import { LocalStorageSettingsRepository } from '../features/settings/data/repositories/LocalStorageSettingsRepository'
import { FakeLibraryRepository, type SharedData } from './FakeLibraryRepository'
import { FakeUserDataRepository } from './FakeUserDataRepository'
import { FakeImageRepository } from './FakeImageRepository'
import { FakeImageUsageRepository } from './FakeImageUsageRepository'
import { FakeSchoolRepository } from './FakeSchoolRepository'
import { FakeTermsRepository } from './FakeTermsRepository'
import { FollowRepositoryImpl } from '../features/library/data/repositories/FollowRepositoryImpl'
import type { FollowedUser } from '../features/library/domain/entities/FollowedUser'
import { BlockRepositoryImpl } from '../features/moderation/data/repositories/BlockRepositoryImpl'
import type { BlockedUser } from '../features/moderation/domain/entities/BlockedUser'
import { ReportRepositoryImpl } from '../features/moderation/data/repositories/ReportRepositoryImpl'
import type { Report } from '../features/moderation/domain/entities/Report'
import { FeedbackRepositoryImpl } from '../features/feedback/data/repositories/FeedbackRepositoryImpl'
import type { Feedback } from '../features/feedback/domain/entities/Feedback'
import { TERMS_VERSION } from '../features/moderation/domain/entities/TermsOfUse'

// Every test user has the id user-1 (see testUser)
export const TEST_USER_ID = 'user-1'

// Documents of the test user in each collection
export interface TestData {
  readonly years?: StudyYear[]
  readonly courses?: Course[]
  readonly chapters?: Chapter[]
  readonly definitions?: DefinitionText[]
  readonly progress?: DefinitionProgress[]
  readonly flashcards?: FlashcardText[]
  readonly flashcardProgress?: FlashcardProgress[]
  readonly deadlines?: Deadline[]
  readonly library?: LibraryEntry[]
  readonly blocks?: BlockedUser[]
  readonly follows?: FollowedUser[]
  // What other users shared
  readonly shared?: SharedData
  // Images already sent this week
  readonly imagesSentThisWeek?: number
}

const memory = <T,>(items: T[] = []) => new InMemoryListStore<T>({ [TEST_USER_ID]: items })

// The real repositories over memory stores, for the tests of use cases
export function createTestRepositories(data: TestData = {}) {
  const stores = {
    years: memory(data.years),
    courses: memory(data.courses),
    chapters: memory(data.chapters),
    definitions: memory(data.definitions),
    progress: memory(data.progress),
    flashcards: memory(data.flashcards),
    flashcardProgress: memory(data.flashcardProgress),
    deadlines: memory(data.deadlines),
    library: memory(data.library),
    reports: memory<Report>(),
    feedback: memory<Feedback>(),
    blocks: memory(data.blocks),
    follows: memory(data.follows),
  }
  return {
    stores,
    yearRepository: new YearRepositoryImpl(stores.years),
    courseRepository: new CourseRepositoryImpl(stores.courses),
    chapterRepository: new ChapterRepositoryImpl(stores.chapters),
    definitionRepository: new DefinitionRepositoryImpl(stores.definitions, stores.progress),
    flashcardRepository: new FlashcardRepositoryImpl(stores.flashcards, stores.flashcardProgress),
    deadlineRepository: new DeadlineRepositoryImpl(stores.deadlines),
    imageRepository: new FakeImageRepository(),
    imageUsageRepository: new FakeImageUsageRepository(data.imagesSentThisWeek),
    libraryEntryRepository: new LibraryEntryRepositoryImpl(stores.library),
    userDataRepository: new FakeUserDataRepository(Object.values(stores)),
    libraryRepository: new FakeLibraryRepository(data.shared),
    reportRepository: new ReportRepositoryImpl(stores.reports),
    blockRepository: new BlockRepositoryImpl(stores.blocks),
    followRepository: new FollowRepositoryImpl(stores.follows),
    imageCleanupDateRepository: new LocalStorageImageCleanupDateRepository(localStorage),
    lastPlaceRepository: new LocalStorageLastPlaceRepository(localStorage),
    recentColorRepository: new LocalStorageRecentColorRepository(localStorage),
    settingsRepository: new LocalStorageSettingsRepository(localStorage),
    // Images of a ZIP: none in the tests, the network is never used
    backupRepository: new BrowserBackupRepository(() => Promise.reject(new Error('offline'))),
    transferRepository: new BrowserTransferRepository(),
    feedbackRepository: new FeedbackRepositoryImpl(stores.feedback),
    androidAppRepository: new FakeAndroidAppRepository(),
  }
}

interface RenderAppOptions extends TestData {
  readonly path?: string
  readonly user?: User | null
  // Username given to every user who signs in; empty: the profile step shows
  readonly username?: string
  readonly schools?: string[]
  // The server never says whether the profile step is needed (offline)
  readonly setupUnknown?: boolean
  // Version of the terms of use every user accepted: below TERMS_VERSION,
  // the terms show first
  readonly termsVersion?: number
}

// Renders the whole app at the given address. The repositories are the real
// ones over memory stores, except auth and profile which are fakes.
export function renderApp({
  path = Routes.home,
  user = null,
  username = 'Marie',
  schools = [],
  setupUnknown = false,
  termsVersion = TERMS_VERSION,
  ...data
}: RenderAppOptions = {}) {
  window.history.replaceState(null, '', path)
  const authRepository = new FakeAuthRepository(user)
  const profileRepository = new FakeProfileRepository()
  profileRepository.unknownSetup = setupUnknown
  if (username !== '') profileRepository.setProfile(TEST_USER_ID, { username })
  const schoolRepository = new FakeSchoolRepository(schools)
  const termsRepository = new FakeTermsRepository(termsVersion)
  termsRepository.unknown = setupUnknown
  const { stores, ...repositories } = createTestRepositories(data)
  const container: AppContainer = {
    authRepository,
    profileRepository,
    schoolRepository,
    termsRepository,
    ...repositories,
  }
  const events = userEvent.setup()
  render(<App container={container} />)
  return {
    ...repositories,
    authRepository,
    profileRepository,
    schoolRepository,
    termsRepository,
    stores,
    user: events,
  }
}
