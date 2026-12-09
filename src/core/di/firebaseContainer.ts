import { collection } from 'firebase/firestore'
import { FirestoreProfileDataSource } from '../../features/account/data/datasources/FirestoreProfileDataSource'
import { FirestoreSchoolDataSource } from '../../features/account/data/datasources/FirestoreSchoolDataSource'
import { ProfileRepositoryImpl } from '../../features/account/data/repositories/ProfileRepositoryImpl'
import { SchoolRepositoryImpl } from '../../features/account/data/repositories/SchoolRepositoryImpl'
import { FirebaseAuthDataSource } from '../../features/auth/data/datasources/FirebaseAuthDataSource'
import { AuthRepositoryImpl } from '../../features/auth/data/repositories/AuthRepositoryImpl'
import { LocalStorageRecentColorRepository } from '../../features/color/data/repositories/LocalStorageRecentColorRepository'
import { courseMapping } from '../../features/course/data/models/CourseModel'
import { CourseRepositoryImpl } from '../../features/course/data/repositories/CourseRepositoryImpl'
import { yearMapping } from '../../features/year/data/models/YearModel'
import { LocalStorageLastPlaceRepository } from '../../features/year/data/repositories/LocalStorageLastPlaceRepository'
import { YearRepositoryImpl } from '../../features/year/data/repositories/YearRepositoryImpl'
import { auth, firestore } from '../firebase/firebase'
import { FirestoreListStore } from '../firebase/FirestoreListStore'
import type { AppContainer } from './AppContainer'

// Collection names shared with the Android app (AppContainer.kt)
const USERS = 'users'
// Reserved usernames, one document per username holding the id of its owner
const USERNAMES = 'usernames'
const SCHOOLS = 'schools'
const YEARS = 'years'
const COURSES = 'courses'

// The real container, only imported by main.tsx: importing it starts Firebase
export function createFirebaseContainer(): AppContainer {
  return {
    authRepository: new AuthRepositoryImpl(new FirebaseAuthDataSource(auth)),
    profileRepository: new ProfileRepositoryImpl(
      new FirestoreProfileDataSource(
        firestore,
        collection(firestore, USERS),
        collection(firestore, USERNAMES),
      ),
    ),
    schoolRepository: new SchoolRepositoryImpl(
      new FirestoreSchoolDataSource(collection(firestore, SCHOOLS)),
    ),
    yearRepository: new YearRepositoryImpl(
      new FirestoreListStore(collection(firestore, YEARS), yearMapping),
    ),
    courseRepository: new CourseRepositoryImpl(
      new FirestoreListStore(collection(firestore, COURSES), courseMapping),
    ),
    lastPlaceRepository: new LocalStorageLastPlaceRepository(localStorage),
    recentColorRepository: new LocalStorageRecentColorRepository(localStorage),
  }
}
