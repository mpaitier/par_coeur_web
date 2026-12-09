import { collection } from 'firebase/firestore'
import { FirestoreProfileDataSource } from '../../features/account/data/datasources/FirestoreProfileDataSource'
import { FirestoreSchoolDataSource } from '../../features/account/data/datasources/FirestoreSchoolDataSource'
import { ProfileRepositoryImpl } from '../../features/account/data/repositories/ProfileRepositoryImpl'
import { SchoolRepositoryImpl } from '../../features/account/data/repositories/SchoolRepositoryImpl'
import { FirebaseAuthDataSource } from '../../features/auth/data/datasources/FirebaseAuthDataSource'
import { AuthRepositoryImpl } from '../../features/auth/data/repositories/AuthRepositoryImpl'
import { auth, firestore } from '../firebase/firebase'
import type { AppContainer } from './AppContainer'

// Collection names shared with the Android app (AppContainer.kt)
const USERS = 'users'
// Reserved usernames, one document per username holding the id of its owner
const USERNAMES = 'usernames'
const SCHOOLS = 'schools'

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
  }
}
