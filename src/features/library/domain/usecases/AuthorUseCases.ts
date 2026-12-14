import { success } from '../../../../core/utils/result'
import type { AuthorProfile } from '../entities/AuthorProfile'
import type { LibraryEntry, LibraryItemType } from '../entities/LibraryEntry'
import type {
  PublicChapter,
  PublicCourse,
  PublicDefinition,
  PublicFlashcard,
} from '../entities/PublicContent'
import type { LibraryRepository, LibraryResultOf } from '../repositories/LibraryRepository'

const collator = new Intl.Collator('fr')

// The page of a user, built from what they share. Every entry of a user
// carries the same username, school and promo: the first one gives them.
// Same as GetAuthorProfileUseCase.kt.
export async function getAuthorProfile(
  repository: LibraryRepository,
  ownerId: string,
): Promise<LibraryResultOf<AuthorProfile>> {
  const result = await repository.getAuthorEntries(ownerId)
  if (!result.ok) return result
  const entries = result.value
  const first = entries.find((it) => it.author.trim() !== '') ?? entries[0]
  const counts: Record<LibraryItemType, number> = {
    COURSE: 0,
    CHAPTER: 0,
    DEFINITION: 0,
    FLASHCARD: 0,
  }
  for (const entry of entries) counts[entry.type]++
  return success({
    ownerId,
    username: first?.author ?? '',
    school: first?.school ?? '',
    promo: first?.promo ?? '',
    courses: entries
      .filter((it) => it.type === 'COURSE')
      .sort((a, b) => collator.compare(a.title, b.title)),
    counts,
  })
}

// A course shared by another user with its public chapters, definitions and
// flashcards, to be read on their page. The chapters come in their order.
// Same as GetSharedCourseUseCase.kt.
export async function getSharedCourse(
  repository: LibraryRepository,
  courseId: string,
): Promise<LibraryResultOf<PublicCourse>> {
  const result = await repository.getCourse(courseId)
  if (!result.ok) return result
  return success({
    ...result.value,
    chapters: [...result.value.chapters].sort((a, b) => a.position - b.position),
  })
}

// The items read on a page, seen as library entries: the copy dialog and
// "already added" work on entries, whatever screen they come from
const pageEntry = (
  author: AuthorProfile,
  type: LibraryItemType,
  itemId: string,
  title: string,
): LibraryEntry => ({
  id: `${type.toLowerCase()}-${itemId}`,
  type,
  itemId,
  title,
  courseName: '',
  chapterTitle: '',
  detail: '',
  teachers: [],
  school: author.school,
  promo: author.promo,
  author: author.username,
  ownerId: author.ownerId,
  level: null,
  naming: 'DEGREE',
  periodType: null,
  period: 0,
  keywords: [],
})

export const chapterEntry = (chapter: PublicChapter, author: AuthorProfile): LibraryEntry =>
  pageEntry(author, 'CHAPTER', chapter.id, chapter.title)

export const definitionEntry = (
  definition: PublicDefinition,
  author: AuthorProfile,
): LibraryEntry => pageEntry(author, 'DEFINITION', definition.id, definition.term)

export const flashcardEntry = (flashcard: PublicFlashcard, author: AuthorProfile): LibraryEntry =>
  pageEntry(author, 'FLASHCARD', flashcard.id, flashcard.question)

// The entry a report on the user points to: their first course, or the page
// itself when they share nothing any more
export const authorReportEntry = (author: AuthorProfile): LibraryEntry =>
  author.courses[0] ?? pageEntry(author, 'COURSE', '', author.username)
