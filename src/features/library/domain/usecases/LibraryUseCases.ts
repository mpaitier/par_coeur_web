import { failure, success } from '../../../../core/utils/result'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import { AddChapterUseCase } from '../../../chapter/domain/usecases/ChapterUseCases'
import type { Course } from '../../../course/domain/entities/Course'
import type { CourseRepository } from '../../../course/domain/repositories/CourseRepository'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import { AddDefinitionUseCase } from '../../../definition/domain/usecases/DefinitionUseCases'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import { AddFlashcardUseCase } from '../../../flashcard/domain/usecases/FlashcardUseCases'
import type { ImageRepository } from '../../../image/domain/repositories/ImageRepository'
import type { ImageUsageRepository } from '../../../image/domain/repositories/ImageUsageRepository'
import {
  CopyImagesUseCase,
  GetImageQuotaUseCase,
} from '../../../image/domain/usecases/ImageUseCases'
import { convertPeriod, isPeriodOf } from '../../../year/domain/entities/PeriodType'
import type { StudyYear, YearPlace } from '../../../year/domain/entities/StudyYear'
import type { LibraryEntry, LibraryItemType } from '../entities/LibraryEntry'
import {
  isAdded,
  type AddedSources,
  type LibraryResult,
  type LibrarySearchResults,
  type PublicDefinition,
  type PublicFlashcard,
} from '../entities/PublicContent'
import type { LibraryRepository, LibraryResultOf } from '../repositories/LibraryRepository'
import { libraryKeywords, searchTokens } from './libraryKeywords'

const collator = new Intl.Collator('fr')

// The shared items of one kind matching every word of the query, in no
// particular order. Same as SearchLibraryUseCase.kt.
export async function searchLibrary(
  repository: LibraryRepository,
  userId: string,
  query: string,
  type: LibraryItemType,
): Promise<LibraryResultOf<LibraryEntry[]>> {
  const tokens = searchTokens(query)
  if (tokens.length === 0) return success([])
  const result = await repository.search(userId, tokens)
  return result.ok ? success(result.value.filter((it) => it.type === type)) : result
}

// The items the user already copied, from the sourceId of their own items
export function addedSources(
  courses: readonly Course[],
  chapters: readonly Chapter[],
  definitions: readonly Definition[],
  flashcards: readonly Flashcard[],
): AddedSources {
  const ids = (items: readonly { sourceId: string }[]) =>
    new Set(items.map((it) => it.sourceId).filter((id) => id !== ''))
  return {
    courseIds: ids(courses),
    chapterIds: ids(chapters),
    definitionIds: ids(definitions),
    flashcardIds: ids(flashcards),
  }
}

// The keywords of the entry without those of its course and chapter names
const matchesItself = (entry: LibraryEntry, tokens: readonly string[]): boolean => {
  const own = new Set(
    libraryKeywords([entry.title, entry.school, entry.promo, entry.author, ...entry.teachers]),
  )
  return tokens.every((token) => own.has(token))
}

// Splits the entries between those matching by their own fields and those
// found through the name of their course or chapter. In each group, items
// the user does not have yet come first, then those already copied, each by
// title. onlyNotAdded drops the copied ones, and the items shared by a
// blocked author never show. Same as ArrangeLibraryResultsUseCase.kt.
export function arrangeLibraryResults(
  entries: readonly LibraryEntry[],
  query: string,
  added: AddedSources,
  onlyNotAdded: boolean,
  blockedUserIds: ReadonlySet<string> = new Set(),
): LibrarySearchResults {
  const tokens = searchTokens(query)
  const results: LibraryResult[] = entries
    .filter((entry) => !blockedUserIds.has(entry.ownerId))
    .map((entry) => ({ entry, alreadyAdded: isAdded(added, entry) }))
    .filter((it) => !(onlyNotAdded && it.alreadyAdded))
    .sort(
      (a, b) =>
        Number(a.alreadyAdded) - Number(b.alreadyAdded) ||
        collator.compare(a.entry.title, b.entry.title),
    )
  return {
    direct: results.filter((it) => matchesItself(it.entry, tokens)),
    related: results.filter((it) => !matchesItself(it.entry, tokens)),
  }
}

// The year and period offered first for a copied course: those of the
// author, among the years of the user, the most recent first. Same as
// MatchYearPlaceUseCase.kt.
export function matchYearPlace(years: readonly StudyYear[], entry: LibraryEntry): YearPlace {
  const sameLevel = years
    .filter((it) => it.level === entry.level)
    .sort((a, b) => b.createdAt - a.createdAt)
  const year = sameLevel.find((it) => it.naming === entry.naming) ?? sameLevel[0]
  if (!year) return { yearId: '', period: entry.period }
  const period =
    entry.periodType === null || !isPeriodOf(entry.periodType, entry.period)
      ? 1
      : convertPeriod(entry.periodType, entry.period, year.periodType)
  return { yearId: year.id, period }
}

// Name given to a copy: the one typed by the user, or the original when left
// blank. Same as copyName in CopyName.kt.
export const copyName = (name: string | undefined, original: string): string =>
  name?.trim() || original

export interface CopyRepositories {
  readonly courseRepository: CourseRepository
  readonly chapterRepository: ChapterRepository
  readonly definitionRepository: DefinitionRepository
  readonly flashcardRepository: FlashcardRepository
  readonly imageRepository: ImageRepository
  readonly imageUsageRepository: ImageUsageRepository
}

// Copies of what others shared. A copy is private, independent of the
// original, without progress; each copied item keeps the id of its original
// as sourceId, so the library shows it as already added. Each copy returns
// the id of the new item. The stored images are duplicated for the user
// (CopyImagesUseCase). name renames the copy: the course name, the chapter
// title, the term or the question, the original one when blank. Same as the
// Copy*UseCase.kt.
export class CopyLibraryUseCases {
  readonly #library: LibraryRepository
  readonly #repositories: CopyRepositories
  readonly #addChapter: AddChapterUseCase
  readonly #addDefinition: AddDefinitionUseCase
  readonly #addFlashcard: AddFlashcardUseCase
  readonly #copyImages: CopyImagesUseCase
  readonly #newId: () => string

  constructor(
    library: LibraryRepository,
    repositories: CopyRepositories,
    newId: () => string = () => crypto.randomUUID(),
  ) {
    this.#library = library
    this.#repositories = repositories
    this.#addChapter = new AddChapterUseCase(
      repositories.chapterRepository,
      repositories.courseRepository,
    )
    this.#addDefinition = new AddDefinitionUseCase(
      repositories.definitionRepository,
      repositories.chapterRepository,
    )
    this.#addFlashcard = new AddFlashcardUseCase(
      repositories.flashcardRepository,
      repositories.chapterRepository,
    )
    this.#copyImages = new CopyImagesUseCase(
      repositories.imageRepository,
      new GetImageQuotaUseCase(
        repositories.definitionRepository,
        repositories.flashcardRepository,
        repositories.imageUsageRepository,
      ),
    )
    this.#newId = newId
  }

  // Into the year and period chosen by the user, with its public chapters,
  // definitions and flashcards
  async copyCourse(
    userId: string,
    courseId: string,
    place: YearPlace,
    name?: string,
  ): Promise<LibraryResultOf<string>> {
    const source = await this.#library.getCourse(courseId)
    if (!source.ok) return source
    const course = source.value
    const newCourseId = this.#newId()
    const { courseRepository, chapterRepository } = this.#repositories
    await courseRepository.addCourse(userId, {
      id: newCourseId,
      name: copyName(name, course.name),
      color: course.color,
      numberedChapters: course.numberedChapters,
      chapterSortOrder: course.chapterSortOrder,
      // Same ids: the chapters keep pointing to their teachers
      teachers: course.teachers,
      isPublic: false,
      sourceId: course.id,
      yearId: place.yearId,
      period: place.period,
    })
    const chapters = [...course.chapters].sort((a, b) => a.position - b.position)
    for (const chapter of chapters) {
      const chapterId = this.#newId()
      await chapterRepository.addChapter(userId, {
        id: chapterId,
        courseId: newCourseId,
        title: chapter.title,
        position: chapter.position,
        createdAt: Date.now(),
        teacherIds: chapter.teacherIds,
        isPublic: true,
        isShared: false,
        sourceId: chapter.id,
      })
      await this.#addContent(userId, chapterId, chapter)
    }
    return success(newCourseId)
  }

  // At the end of one of the courses of the user. The teachers stay with
  // the original course.
  async copyChapter(
    userId: string,
    chapterId: string,
    targetCourseId: string,
    title?: string,
  ): Promise<LibraryResultOf<string>> {
    const source = await this.#library.getChapter(chapterId)
    if (!source.ok) return source
    const chapter = await this.#addChapter.execute(
      userId,
      targetCourseId,
      copyName(title, source.value.title),
      source.value.id,
    )
    if (!chapter) return failure('FAILED')
    await this.#addContent(userId, chapter.id, source.value)
    return success(chapter.id)
  }

  async copyDefinition(
    userId: string,
    definitionId: string,
    targetChapterId: string,
    newTerm?: string,
  ): Promise<LibraryResultOf<string>> {
    const source = await this.#library.getDefinition(definitionId)
    if (!source.ok) return source
    const { term, content, id, images } = source.value
    const copiedImages = await this.#copyImages.execute(userId, images)
    const copy = await this.#addDefinition.execute(
      userId,
      targetChapterId,
      copyName(newTerm, term),
      content,
      id,
      copiedImages,
    )
    return copy ? success(copy.id) : failure('FAILED')
  }

  async copyFlashcard(
    userId: string,
    flashcardId: string,
    targetChapterId: string,
    newQuestion?: string,
  ): Promise<LibraryResultOf<string>> {
    const source = await this.#library.getFlashcard(flashcardId)
    if (!source.ok) return source
    const { question, answer, id, images, hint, answerTemplate } = source.value
    const copiedImages = await this.#copyImages.execute(userId, images)
    const copy = await this.#addFlashcard.execute(
      userId,
      targetChapterId,
      copyName(newQuestion, question),
      answer,
      id,
      copiedImages,
      { hint, answerTemplate },
    )
    return copy ? success(copy.id) : failure('FAILED')
  }

  async #addContent(
    userId: string,
    chapterId: string,
    source: {
      readonly definitions: readonly PublicDefinition[]
      readonly flashcards: readonly PublicFlashcard[]
    },
  ) {
    for (const it of source.definitions) {
      const images = await this.#copyImages.execute(userId, it.images)
      await this.#addDefinition.execute(userId, chapterId, it.term, it.content, it.id, images)
    }
    for (const it of source.flashcards) {
      const images = await this.#copyImages.execute(userId, it.images)
      await this.#addFlashcard.execute(userId, chapterId, it.question, it.answer, it.id, images, it)
    }
  }
}
