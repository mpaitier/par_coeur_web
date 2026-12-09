import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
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
