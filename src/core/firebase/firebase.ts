import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getStorage, type FirebaseStorage } from 'firebase/storage'
import {
  CACHE_SIZE_UNLIMITED,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'
import { readFirebaseConfig } from './firebaseConfig'

// Same Firebase project as the Android app: same accounts, same data
export const firebaseApp = initializeApp(readFirebaseConfig(import.meta.env))

export const auth = getAuth(firebaseApp)
auth.languageCode = 'fr'

// Like on Android: an unlimited local cache, so the site keeps working
// offline and writes wait there for the network. The tab manager shares
// this cache between several open tabs.
export const firestore = initializeFirestore(firebaseApp, {
  localCache: persistentLocalCache({
    cacheSizeBytes: CACHE_SIZE_UNLIMITED,
    tabManager: persistentMultipleTabManager(),
  }),
})

// Offline, a Storage call gives up after this time instead of retrying for minutes
const STORAGE_RETRY_MILLIS = 15_000

let imageStorage: FirebaseStorage | null = null

// Images sent from the site, created on first use: a project without Storage
// (or without VITE_FIREBASE_STORAGE_BUCKET) only makes the images fail
export function getImageStorage(): FirebaseStorage {
  if (imageStorage === null) {
    imageStorage = getStorage(firebaseApp)
    imageStorage.maxUploadRetryTime = STORAGE_RETRY_MILLIS
    imageStorage.maxOperationRetryTime = STORAGE_RETRY_MILLIS
  }
  return imageStorage
}
