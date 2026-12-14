import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import { sortChapters } from '../../../chapter/domain/usecases/ChapterOrder'
import {
  AddRecentColorUseCase,
  GetRecentColorsUseCase,
} from '../../../color/domain/usecases/RecentColorUseCases'
import type { Course } from '../../../course/domain/entities/Course'
import type { StudyYear, YearPlace } from '../../../year/domain/entities/StudyYear'
import type { YearChanges } from '../../../year/domain/repositories/YearRepository'
import { AddYearUseCase } from '../../../year/domain/usecases/YearUseCases'
import type { LibraryEntry } from '../../domain/entities/LibraryEntry'
import type { LibraryResultOf } from '../../domain/repositories/LibraryRepository'
import { CopyLibraryUseCases, matchYearPlace } from '../../domain/usecases/LibraryUseCases'

// A course of the user and its chapters in their order, where a copy can go
export interface CopyTarget {
  readonly course: Course
  readonly chapters: readonly Chapter[]
}

// Where a copy goes: a year and a period for a course, a course for a
// chapter, a chapter for a definition or a flashcard
export type CopyDestination =
  | { readonly kind: 'PLACE'; readonly place: YearPlace }
  | { readonly kind: 'COURSE'; readonly course: Course }
  | { readonly kind: 'CHAPTER'; readonly chapter: Chapter }

// Name of the course or chapter receiving the copy, empty for a whole course
export function destinationName(destination: CopyDestination): string {
  switch (destination.kind) {
    case 'PLACE':
      return ''
    case 'COURSE':
      return destination.course.name
    case 'CHAPTER':
      return destination.chapter.title
  }
}

export type LibraryCopier = ReturnType<typeof useLibraryCopier>

const collator = new Intl.Collator('fr')

// What the library and the user pages need to copy a shared item: the
// courses, chapters and years where it can go, and the copy itself. Same as
// LibraryCopier.kt.
export function useLibraryCopier(userId: string) {
  const container = useAppContainer()
  const { libraryRepository, yearRepository, recentColorRepository } = container
  const actions = useMemo(
    () => ({
      copy: new CopyLibraryUseCases(libraryRepository, container),
      addYear: new AddYearUseCase(yearRepository),
      getRecentColors: new GetRecentColorsUseCase(recentColorRepository),
      addRecentColor: new AddRecentColorUseCase(recentColorRepository),
    }),
    [container, libraryRepository, yearRepository, recentColorRepository],
  )
  const [courses, setCourses] = useState<readonly Course[]>([])
  const [chapters, setChapters] = useState<readonly Chapter[]>([])
  const [years, setYears] = useState<readonly StudyYear[]>([])
  const [recentColors, setRecentColors] = useState(() => actions.getRecentColors.execute())

  useEffect(
    () => container.courseRepository.observeCourses(userId, setCourses),
    [container, userId],
  )
  useEffect(
    () => container.chapterRepository.observeChapters(userId, setChapters),
    [container, userId],
  )
  useEffect(() => yearRepository.observeYears(userId, setYears), [yearRepository, userId])

  const copyTargets = useMemo(
    (): CopyTarget[] =>
      [...courses]
        .sort((a, b) => collator.compare(a.name, b.name))
        .map((course) => ({
          course,
          chapters: sortChapters(
            chapters.filter((it) => it.courseId === course.id),
            'CREATION',
          ),
        })),
    [courses, chapters],
  )

  return {
    copyTargets,
    years,
    recentColors,
    // The year and period offered first for a copied course: those of the author
    suggestedPlace: (entry: LibraryEntry): YearPlace => matchYearPlace(years, entry),
    // A year created from the copy dialog, selected there once saved
    addYear: async (draft: YearChanges): Promise<StudyYear> => {
      actions.addRecentColor.execute(draft.color)
      setRecentColors(actions.getRecentColors.execute())
      return actions.addYear.execute(userId, draft)
    },
    // Copies the item under name (its original name when blank). The id of the copy.
    copy: (
      entry: LibraryEntry,
      destination: CopyDestination,
      name: string,
    ): Promise<LibraryResultOf<string>> => {
      const { copy } = actions
      switch (destination.kind) {
        case 'PLACE':
          return copy.copyCourse(userId, entry.itemId, destination.place, name)
        case 'COURSE':
          return copy.copyChapter(userId, entry.itemId, destination.course.id, name)
        case 'CHAPTER':
          return entry.type === 'FLASHCARD'
            ? copy.copyFlashcard(userId, entry.itemId, destination.chapter.id, name)
            : copy.copyDefinition(userId, entry.itemId, destination.chapter.id, name)
      }
    },
  }
}
