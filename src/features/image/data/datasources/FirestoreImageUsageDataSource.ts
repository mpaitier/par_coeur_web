import {
  doc,
  getDoc,
  increment,
  onSnapshot,
  setDoc,
  type CollectionReference,
  type DocumentSnapshot,
} from 'firebase/firestore'
import type { ImageUsage, ImageUsageDataSource } from './ImageUsageDataSource'

const WEEK_FIELD = 'imageWeek'
const COUNT_FIELD = 'imageWeekCount'

function usageOf(snapshot: DocumentSnapshot): ImageUsage {
  const week: unknown = snapshot.get(WEEK_FIELD)
  const count: unknown = snapshot.get(COUNT_FIELD)
  return {
    week: typeof week === 'string' ? week : '',
    count: typeof count === 'number' ? count : 0,
  }
}

// Two fields of the profile document users/{userId}, written by the app too
// (FirestoreImageUsageDataSource.kt). The other saves of this document never
// write them: they merge only their own fields.
export class FirestoreImageUsageDataSource implements ImageUsageDataSource {
  readonly #users: CollectionReference

  constructor(users: CollectionReference) {
    this.#users = users
  }

  observe(userId: string, listener: (usage: ImageUsage) => void): () => void {
    return onSnapshot(
      doc(this.#users, userId),
      (snapshot) => listener(usageOf(snapshot)),
      (error) => console.error('Listening to the images sent failed', error),
    )
  }

  async get(userId: string): Promise<ImageUsage> {
    return usageOf(await getDoc(doc(this.#users, userId)))
  }

  // Not awaited, like every write. The increment adds up the images sent at
  // the same time from two devices.
  add(userId: string, week: string, count: number, isNewWeek: boolean): void {
    setDoc(
      doc(this.#users, userId),
      { [WEEK_FIELD]: week, [COUNT_FIELD]: isNewWeek ? count : increment(count) },
      { merge: true },
    ).catch((error: unknown) => console.error('Saving the images sent failed', error))
  }
}
