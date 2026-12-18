import {
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  where,
  type CollectionReference,
  type DocumentData,
} from 'firebase/firestore'
import { OWNER_ID_FIELD } from '../../../../core/firebase/FirestoreListStore'
import { VISIBILITY_PUBLIC } from '../../../../core/firebase/visibility'
import { failure, success } from '../../../../core/utils/result'
import { chapterMapping } from '../../../chapter/data/models/ChapterModel'
import { courseMapping } from '../../../course/data/models/CourseModel'
import { definitionTextMapping } from '../../../definition/data/models/DefinitionModels'
import { flashcardTextMapping } from '../../../flashcard/data/models/FlashcardModels'
import type { LibraryEntry } from '../../domain/entities/LibraryEntry'
import type {
  PublicChapter,
  PublicDefinition,
  PublicFlashcard,
} from '../../domain/entities/PublicContent'
import type {
  LibraryRepository,
  LibraryResultOf,
} from '../../domain/repositories/LibraryRepository'
import { libraryEntryMapping } from '../models/LibraryEntryModel'

// Most results read for one search; the other words are checked here
const SEARCH_LIMIT = 100
const VISIBILITY_FIELD = 'visibility'

export interface LibraryCollections {
  readonly library: CollectionReference
  readonly courses: CollectionReference
  readonly chapters: CollectionReference
  readonly definitions: CollectionReference
  readonly flashcards: CollectionReference
}

class NotShared extends Error {}

async function attempt<T>(block: () => Promise<T>): Promise<LibraryResultOf<T>> {
  try {
    return success(await block())
  } catch (error) {
    if (!(error instanceof NotShared)) console.error('Library read failed', error)
    return failure('FAILED')
  }
}

// Reads what the other users shared, like LibraryDataSource.kt and
// LibraryRepositoryImpl.kt. The queries only ask for PUBLIC documents: the
// Firestore rules refuse any other.
export class FirestoreLibraryRepository implements LibraryRepository {
  readonly #collections: LibraryCollections

  constructor(collections: LibraryCollections) {
    this.#collections = collections
  }

  // Firestore matches one keyword per query: the longest word, the most
  // selective, is asked for and the others are checked here
  search(userId: string, tokens: readonly string[]): Promise<LibraryResultOf<LibraryEntry[]>> {
    return attempt(async () => {
      const mainToken = [...tokens].sort((a, b) => b.length - a.length)[0]
      if (mainToken === undefined) return []
      const snapshot = await getDocs(
        query(
          this.#collections.library,
          where('keywords', 'array-contains', mainToken),
          limit(SEARCH_LIMIT),
        ),
      )
      return snapshot.docs.flatMap((document) => {
        const data = document.data()
        if (data[OWNER_ID_FIELD] === userId) return []
        const entry = libraryEntryMapping.read(document.id, data)
        if (!entry || !tokens.every((token) => entry.keywords.includes(token))) return []
        return [entry]
      })
    })
  }

  // The rules let any signed-in user read the library: the entries of one
  // user give their page, like LibraryDataSource.entriesOf
  getAuthorEntries(ownerId: string): Promise<LibraryResultOf<LibraryEntry[]>> {
    return attempt(async () => {
      const snapshot = await getDocs(
        query(this.#collections.library, where(OWNER_ID_FIELD, '==', ownerId)),
      )
      return snapshot.docs.flatMap((document) => {
        const entry = libraryEntryMapping.read(document.id, document.data())
        return entry ? [entry] : []
      })
    })
  }

  getCourse(courseId: string) {
    return attempt(async () => {
      const data = await this.#read(this.#collections.courses, courseId)
      const course = courseMapping.read(courseId, data)
      if (!course) throw new NotShared()
      const chapters = await this.#publicChildren(this.#collections.chapters, 'courseId', courseId)
      return {
        id: course.id,
        name: course.name,
        color: course.color,
        numberedChapters: course.numberedChapters,
        chapterSortOrder: course.chapterSortOrder,
        teachers: course.teachers,
        chapters: await Promise.all(
          chapters.map(({ id, data: chapterData }) => this.#chapterFrom(id, chapterData)),
        ),
      }
    })
  }

  getChapter(chapterId: string) {
    return attempt(async () => {
      const chapter = await this.#chapterFrom(
        chapterId,
        await this.#read(this.#collections.chapters, chapterId),
      )
      // Copied alone, a chapter leaves its teachers with the original course
      return { ...chapter, teacherIds: [] }
    })
  }

  getDefinition(definitionId: string) {
    return attempt(async () =>
      this.#definitionFrom(
        definitionId,
        await this.#read(this.#collections.definitions, definitionId),
      ),
    )
  }

  getFlashcard(flashcardId: string) {
    return attempt(async () =>
      this.#flashcardFrom(flashcardId, await this.#read(this.#collections.flashcards, flashcardId)),
    )
  }

  // A shared document, or NotShared
  async #read(collection: CollectionReference, id: string): Promise<DocumentData> {
    const snapshot = await getDoc(doc(collection, id))
    const data = snapshot.data()
    if (!data || data[VISIBILITY_FIELD] !== VISIBILITY_PUBLIC) throw new NotShared()
    return data
  }

  async #publicChildren(collection: CollectionReference, parentField: string, parentId: string) {
    const snapshot = await getDocs(
      query(
        collection,
        where(parentField, '==', parentId),
        where(VISIBILITY_FIELD, '==', VISIBILITY_PUBLIC),
      ),
    )
    return snapshot.docs.map((it) => ({ id: it.id, data: it.data() }))
  }

  async #chapterFrom(id: string, data: DocumentData): Promise<PublicChapter> {
    const chapter = chapterMapping.read(id, data)
    if (!chapter) throw new NotShared()
    const [definitions, flashcards] = await Promise.all([
      this.#publicChildren(this.#collections.definitions, 'chapterId', id),
      this.#publicChildren(this.#collections.flashcards, 'chapterId', id),
    ])
    return {
      id,
      title: chapter.title,
      position: chapter.position,
      teacherIds: chapter.teacherIds,
      definitions: definitions.map((it) => this.#definitionFrom(it.id, it.data)),
      flashcards: flashcards.map((it) => this.#flashcardFrom(it.id, it.data)),
    }
  }

  #definitionFrom(id: string, data: DocumentData): PublicDefinition {
    const text = definitionTextMapping.read(id, data)
    if (!text) throw new NotShared()
    return { id, term: text.term, content: text.content, images: text.images }
  }

  #flashcardFrom(id: string, data: DocumentData): PublicFlashcard {
    const text = flashcardTextMapping.read(id, data)
    if (!text) throw new NotShared()
    return {
      id,
      question: text.question,
      answer: text.answer,
      images: text.images,
      hint: text.hint,
      answerTemplate: text.answerTemplate,
    }
  }
}
