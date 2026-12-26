import { collection, type Firestore } from 'firebase/firestore'
import { FirestoreProfileDataSource } from '../../features/account/data/datasources/FirestoreProfileDataSource'
import { FirestoreUserDataRepository } from '../../features/account/data/repositories/FirestoreUserDataRepository'
import { FirestoreSchoolDataSource } from '../../features/account/data/datasources/FirestoreSchoolDataSource'
import { ProfileRepositoryImpl } from '../../features/account/data/repositories/ProfileRepositoryImpl'
import { SchoolRepositoryImpl } from '../../features/account/data/repositories/SchoolRepositoryImpl'
import { FirebaseAuthDataSource } from '../../features/auth/data/datasources/FirebaseAuthDataSource'
import { AuthRepositoryImpl } from '../../features/auth/data/repositories/AuthRepositoryImpl'
import { BrowserBackupRepository } from '../../features/backup/data/repositories/BrowserBackupRepository'
import { BrowserTransferRepository } from '../../features/transfer/data/repositories/BrowserTransferRepository'
import { chapterMapping } from '../../features/chapter/data/models/ChapterModel'
import { ChapterRepositoryImpl } from '../../features/chapter/data/repositories/ChapterRepositoryImpl'
import { LocalStorageRecentColorRepository } from '../../features/color/data/repositories/LocalStorageRecentColorRepository'
import { courseMapping } from '../../features/course/data/models/CourseModel'
import { CourseRepositoryImpl } from '../../features/course/data/repositories/CourseRepositoryImpl'
import { deadlineMapping } from '../../features/deadline/data/models/DeadlineModel'
import { DeadlineRepositoryImpl } from '../../features/deadline/data/repositories/DeadlineRepositoryImpl'
import {
  definitionProgressMapping,
  definitionTextMapping,
} from '../../features/definition/data/models/DefinitionModels'
import { DefinitionRepositoryImpl } from '../../features/definition/data/repositories/DefinitionRepositoryImpl'
import {
  flashcardProgressMapping,
  flashcardTextMapping,
} from '../../features/flashcard/data/models/FlashcardModels'
import { FlashcardRepositoryImpl } from '../../features/flashcard/data/repositories/FlashcardRepositoryImpl'
import { GitHubAndroidAppRepository } from '../../features/download/data/repositories/GitHubAndroidAppRepository'
import { feedbackMapping } from '../../features/feedback/data/models/FeedbackModel'
import { FeedbackRepositoryImpl } from '../../features/feedback/data/repositories/FeedbackRepositoryImpl'
import { FirestoreImageUsageDataSource } from '../../features/image/data/datasources/FirestoreImageUsageDataSource'
import { ImageUsageRepositoryImpl } from '../../features/image/data/repositories/ImageUsageRepositoryImpl'
import { FirebaseImageRepository } from '../../features/image/data/repositories/FirebaseImageRepository'
import { LocalStorageImageCleanupDateRepository } from '../../features/image/data/repositories/LocalStorageImageCleanupDateRepository'
import { followMapping } from '../../features/library/data/models/FollowModel'
import { FollowRepositoryImpl } from '../../features/library/data/repositories/FollowRepositoryImpl'
import { libraryEntryMapping } from '../../features/library/data/models/LibraryEntryModel'
import { FirestoreLibraryRepository } from '../../features/library/data/repositories/FirestoreLibraryRepository'
import { LibraryEntryRepositoryImpl } from '../../features/library/data/repositories/LibraryEntryRepositoryImpl'
import { blockMapping } from '../../features/moderation/data/models/BlockModel'
import { reportMapping } from '../../features/moderation/data/models/ReportModel'
import { BlockRepositoryImpl } from '../../features/moderation/data/repositories/BlockRepositoryImpl'
import { ReportRepositoryImpl } from '../../features/moderation/data/repositories/ReportRepositoryImpl'
import { FirestoreTermsRepository } from '../../features/moderation/data/repositories/FirestoreTermsRepository'
import { LocalStorageSettingsRepository } from '../../features/settings/data/repositories/LocalStorageSettingsRepository'
import { yearMapping } from '../../features/year/data/models/YearModel'
import { LocalStorageLastPlaceRepository } from '../../features/year/data/repositories/LocalStorageLastPlaceRepository'
import { YearRepositoryImpl } from '../../features/year/data/repositories/YearRepositoryImpl'
import {
  BLOCKS,
  CHAPTERS,
  COURSES,
  DEADLINES,
  DEFINITIONS,
  FEEDBACK,
  FLASHCARDS,
  FLASHCARD_PROGRESS,
  FOLLOWS,
  LIBRARY,
  OWNED_COLLECTIONS,
  PROGRESS,
  REPORTS,
  SCHOOLS,
  USERNAMES,
  USERS,
  YEARS,
} from '../firebase/collections'
import { auth, firestore, getImageStorage } from '../firebase/firebase'
import { FirestoreListStore, type FirestoreMapping } from '../firebase/FirestoreListStore'
import type { AppContainer } from './AppContainer'

const store = <T>(db: Firestore, name: string, mapping: FirestoreMapping<T>) =>
  new FirestoreListStore(collection(db, name), mapping)

// The real container, only imported by main.tsx: importing it starts Firebase
export function createFirebaseContainer(): AppContainer {
  const imageRepository = new FirebaseImageRepository(getImageStorage)
  return {
    authRepository: new AuthRepositoryImpl(new FirebaseAuthDataSource(auth)),
    profileRepository: new ProfileRepositoryImpl(
      new FirestoreProfileDataSource(
        firestore,
        collection(firestore, USERS),
        collection(firestore, USERNAMES),
      ),
    ),
    termsRepository: new FirestoreTermsRepository(collection(firestore, USERS)),
    schoolRepository: new SchoolRepositoryImpl(
      new FirestoreSchoolDataSource(collection(firestore, SCHOOLS)),
    ),
    userDataRepository: new FirestoreUserDataRepository(
      firestore,
      OWNED_COLLECTIONS.map((name) => collection(firestore, name)),
      collection(firestore, USERS),
      (userId) => imageRepository.deleteAll(userId),
    ),
    libraryRepository: new FirestoreLibraryRepository({
      library: collection(firestore, LIBRARY),
      courses: collection(firestore, COURSES),
      chapters: collection(firestore, CHAPTERS),
      definitions: collection(firestore, DEFINITIONS),
      flashcards: collection(firestore, FLASHCARDS),
    }),
    reportRepository: new ReportRepositoryImpl(store(firestore, REPORTS, reportMapping)),
    blockRepository: new BlockRepositoryImpl(store(firestore, BLOCKS, blockMapping)),
    followRepository: new FollowRepositoryImpl(store(firestore, FOLLOWS, followMapping)),
    yearRepository: new YearRepositoryImpl(store(firestore, YEARS, yearMapping)),
    courseRepository: new CourseRepositoryImpl(store(firestore, COURSES, courseMapping)),
    chapterRepository: new ChapterRepositoryImpl(store(firestore, CHAPTERS, chapterMapping)),
    definitionRepository: new DefinitionRepositoryImpl(
      store(firestore, DEFINITIONS, definitionTextMapping),
      store(firestore, PROGRESS, definitionProgressMapping),
    ),
    flashcardRepository: new FlashcardRepositoryImpl(
      store(firestore, FLASHCARDS, flashcardTextMapping),
      store(firestore, FLASHCARD_PROGRESS, flashcardProgressMapping),
    ),
    deadlineRepository: new DeadlineRepositoryImpl(store(firestore, DEADLINES, deadlineMapping)),
    imageRepository,
    imageUsageRepository: new ImageUsageRepositoryImpl(
      new FirestoreImageUsageDataSource(collection(firestore, USERS)),
    ),
    libraryEntryRepository: new LibraryEntryRepositoryImpl(
      store(firestore, LIBRARY, libraryEntryMapping),
    ),
    imageCleanupDateRepository: new LocalStorageImageCleanupDateRepository(localStorage),
    lastPlaceRepository: new LocalStorageLastPlaceRepository(localStorage),
    recentColorRepository: new LocalStorageRecentColorRepository(localStorage),
    settingsRepository: new LocalStorageSettingsRepository(localStorage),
    backupRepository: new BrowserBackupRepository(),
    transferRepository: new BrowserTransferRepository(),
    feedbackRepository: new FeedbackRepositoryImpl(store(firestore, FEEDBACK, feedbackMapping)),
    androidAppRepository: new GitHubAndroidAppRepository(),
  }
}
