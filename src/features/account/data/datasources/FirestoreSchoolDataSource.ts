import { doc, getDoc, onSnapshot, setDoc, type CollectionReference } from 'firebase/firestore'
import type { SchoolDataSource } from './SchoolDataSource'
import { schoolKey } from './schoolKey'

const NAME = 'name'

// One document per school: schools/{key} with its name as typed the first
// time. Every signed-in user reads the list.
export class FirestoreSchoolDataSource implements SchoolDataSource {
  readonly #schools: CollectionReference

  constructor(schools: CollectionReference) {
    this.#schools = schools
  }

  observeSchools(listener: (schools: readonly string[]) => void): () => void {
    return onSnapshot(
      this.#schools,
      (snapshot) => {
        const names: string[] = []
        for (const document of snapshot.docs) {
          const name: unknown = document.get(NAME)
          if (typeof name === 'string') names.push(name)
        }
        listener(names)
      },
      (error) => {
        console.error('Listening to the schools failed', error)
        listener([])
      },
    )
  }

  // Not awaited, like every write. An existing school keeps its first spelling.
  add(name: string): void {
    const key = schoolKey(name)
    if (key === '') return
    const document = doc(this.#schools, key)
    getDoc(document)
      .then((snapshot) => (snapshot.exists() ? undefined : setDoc(document, { [NAME]: name })))
      .catch((error: unknown) => console.error('Adding the school failed', error))
  }
}
