import { markdownToPlainText } from '../../../../core/markdown/markdown'
import type { Profile } from '../../../account/domain/entities/Profile'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { StudyYear } from '../../../year/domain/entities/StudyYear'
import type { LibraryEntry, LibraryItemType } from '../entities/LibraryEntry'
import { libraryKeywords } from './libraryKeywords'

// Length of the start of a definition or of an answer shown in the library
const DETAIL_LENGTH = 280

interface EntryFields {
  readonly type: LibraryItemType
  readonly itemId: string
  readonly title: string
  readonly courseName?: string
  readonly chapterTitle?: string
  readonly detail?: string
  readonly teachers?: readonly string[]
}

// The library entries of the user: one per course, chapter, definition and
// flashcard really shared. Username, school and promo come from the profile,
// so a search on them finds what a user, a school or a class shared. The year
// and period of the course are copied: the years stay private, the entries
// are not. Same as BuildLibraryEntriesUseCase.kt.
export function buildLibraryEntries(
  courses: readonly Course[],
  chapters: readonly Chapter[],
  definitions: readonly Definition[],
  flashcards: readonly Flashcard[],
  years: readonly StudyYear[],
  profile: Profile,
): LibraryEntry[] {
  const yearsById = new Map(years.map((it) => [it.id, it]))
  const coursesById = new Map(courses.map((it) => [it.id, it]))
  const chaptersById = new Map(chapters.map((it) => [it.id, it]))

  const entry = (course: Course, fields: EntryFields): LibraryEntry => {
    const courseName = fields.courseName ?? ''
    const chapterTitle = fields.chapterTitle ?? ''
    const teachers = fields.teachers ?? []
    const year = yearsById.get(course.yearId)
    return {
      // The type in the id keeps a course and a chapter with the same id apart
      id: `${fields.type.toLowerCase()}-${fields.itemId}`,
      type: fields.type,
      itemId: fields.itemId,
      title: fields.title,
      courseName,
      chapterTitle,
      detail: fields.detail ?? '',
      teachers,
      school: profile.school,
      promo: profile.promo,
      author: profile.username,
      ownerId: '',
      level: year?.level ?? null,
      naming: year?.naming ?? 'DEGREE',
      periodType: year?.periodType ?? null,
      period: year ? course.period : 0,
      keywords: libraryKeywords([
        fields.title,
        courseName,
        chapterTitle,
        profile.school,
        profile.promo,
        profile.username,
        ...teachers,
      ]),
    }
  }
  // The chapter and the course of a definition or a flashcard, when both exist
  const placeOf = (chapterId: string) => {
    const chapter = chaptersById.get(chapterId)
    const course = chapter && coursesById.get(chapter.courseId)
    return chapter && course ? { chapter, course } : null
  }

  const courseEntries = courses
    .filter((course) => course.isPublic)
    .map((course) =>
      entry(course, {
        type: 'COURSE',
        itemId: course.id,
        title: course.name,
        teachers: course.teachers.map((it) => it.name),
      }),
    )
  const chapterEntries = chapters
    .filter((chapter) => chapter.isShared)
    .flatMap((chapter) => {
      const course = coursesById.get(chapter.courseId)
      if (!course) return []
      return [
        entry(course, {
          type: 'CHAPTER',
          itemId: chapter.id,
          title: chapter.title,
          courseName: course.name,
          teachers: course.teachers
            .filter((it) => chapter.teacherIds.includes(it.id))
            .map((it) => it.name),
        }),
      ]
    })
  const definitionEntries = definitions
    .filter((definition) => definition.isShared)
    .flatMap((definition) => {
      const place = placeOf(definition.chapterId)
      if (!place) return []
      return [
        entry(place.course, {
          type: 'DEFINITION',
          itemId: definition.id,
          title: definition.term,
          courseName: place.course.name,
          chapterTitle: place.chapter.title,
          detail: definition.content.slice(0, DETAIL_LENGTH),
        }),
      ]
    })
  const flashcardEntries = flashcards
    .filter((flashcard) => flashcard.isShared)
    .flatMap((flashcard) => {
      const place = placeOf(flashcard.chapterId)
      if (!place) return []
      return [
        entry(place.course, {
          type: 'FLASHCARD',
          itemId: flashcard.id,
          // Without its Markdown, like BuildLibraryEntriesUseCase.kt
          title: markdownToPlainText(flashcard.question),
          courseName: place.course.name,
          chapterTitle: place.chapter.title,
          detail: flashcard.answer.slice(0, DETAIL_LENGTH),
        }),
      ]
    })
  return [...courseEntries, ...chapterEntries, ...definitionEntries, ...flashcardEntries]
}
