import { failure, success } from '../core/utils/result'
import type { LibraryEntry } from '../features/library/domain/entities/LibraryEntry'
import type {
  PublicChapter,
  PublicCourse,
  PublicDefinition,
  PublicFlashcard,
} from '../features/library/domain/entities/PublicContent'
import type {
  LibraryRepository,
  LibraryResultOf,
} from '../features/library/domain/repositories/LibraryRepository'

// What other users shared, in memory: entries with their owner, and the
// public courses they come from. failNext makes the next call fail.
export interface SharedData {
  readonly entries: readonly { readonly ownerId: string; readonly entry: LibraryEntry }[]
  readonly courses: readonly PublicCourse[]
}

export class FakeLibraryRepository implements LibraryRepository {
  readonly #data: SharedData
  failNext = false
  readonly searches: string[][] = []

  constructor(data: SharedData = { entries: [], courses: [] }) {
    this.#data = data
  }

  search(userId: string, tokens: readonly string[]) {
    this.searches.push([...tokens])
    return this.#answer(() =>
      this.#data.entries
        .filter((it) => it.ownerId !== userId)
        .map((it) => ({ ...it.entry, ownerId: it.ownerId }))
        .filter((entry) => tokens.every((token) => entry.keywords.includes(token))),
    )
  }

  getAuthorEntries(ownerId: string) {
    return this.#answer(() =>
      this.#data.entries
        .filter((it) => it.ownerId === ownerId)
        .map((it) => ({ ...it.entry, ownerId: it.ownerId })),
    )
  }

  getCourse(courseId: string) {
    return this.#answer(() => this.#data.courses.find((it) => it.id === courseId))
  }

  getChapter(chapterId: string) {
    return this.#answer(() => {
      const chapter = this.#chapters().find((it) => it.id === chapterId)
      return chapter && { ...chapter, teacherIds: [] }
    })
  }

  getDefinition(definitionId: string) {
    return this.#answer(() =>
      this.#chapters()
        .flatMap((it): readonly PublicDefinition[] => it.definitions)
        .find((it) => it.id === definitionId),
    )
  }

  getFlashcard(flashcardId: string) {
    return this.#answer(() =>
      this.#chapters()
        .flatMap((it): readonly PublicFlashcard[] => it.flashcards)
        .find((it) => it.id === flashcardId),
    )
  }

  #chapters(): PublicChapter[] {
    return this.#data.courses.flatMap((it) => it.chapters)
  }

  #answer<T>(read: () => T | undefined): Promise<LibraryResultOf<T>> {
    const fail = this.failNext
    this.failNext = false
    const value = fail ? undefined : read()
    return Promise.resolve(value === undefined ? failure('FAILED') : success(value))
  }
}
