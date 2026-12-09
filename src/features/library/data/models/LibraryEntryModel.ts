import type { DocumentData } from 'firebase/firestore'
import { textField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'

// Search entry of a shared item (collection "library"), same documents as
// LibraryEntryModel.kt. Only what the deletion needs for now: the library
// feature reads the rest.
export interface LibraryEntryRef {
  readonly id: string
  readonly type: string
  readonly itemId: string
}

export const libraryEntryRefMapping: FirestoreMapping<LibraryEntryRef> = {
  idOf: (entry) => entry.id,
  read: (id: string, data: DocumentData): LibraryEntryRef => ({
    id,
    type: textField(data.type),
    itemId: textField(data.itemId),
  }),
  write: (entry) => ({ id: entry.id, type: entry.type, itemId: entry.itemId }),
}
