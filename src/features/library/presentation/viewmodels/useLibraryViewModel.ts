import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import { sortChapters } from '../../../chapter/domain/usecases/ChapterOrder'
import {
  AddRecentColorUseCase,
  GetRecentColorsUseCase,
} from '../../../color/domain/usecases/RecentColorUseCases'
import type { Course } from '../../../course/domain/entities/Course'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { BlockedUser } from '../../../moderation/domain/entities/BlockedUser'
import type { ReportReason, ReportTarget } from '../../../moderation/domain/entities/Report'
import {
  BlockAuthorUseCase,
  ObserveBlockedUsersUseCase,
} from '../../../moderation/domain/usecases/BlockUseCases'
import { ReportLibraryEntryUseCase } from '../../../moderation/domain/usecases/ReportUseCases'
import type { StudyYear, YearPlace } from '../../../year/domain/entities/StudyYear'
import type { YearChanges } from '../../../year/domain/repositories/YearRepository'
import { AddYearUseCase } from '../../../year/domain/usecases/YearUseCases'
import type { LibraryEntry, LibraryItemType } from '../../domain/entities/LibraryEntry'
import type { LibrarySearchResults } from '../../domain/entities/PublicContent'
import type { LibraryResultOf } from '../../domain/repositories/LibraryRepository'
import {
  addedSources,
  arrangeLibraryResults,
  CopyLibraryUseCases,
  matchYearPlace,
  searchLibrary,
} from '../../domain/usecases/LibraryUseCases'

// A course of the user and its chapters in their order, where a copy can go
export interface CopyTarget {
  readonly course: Course
  readonly chapters: readonly Chapter[]
}

// Result of the last copy, report or block, shown under the search field.
// target is the name of the course or chapter a copy went into, empty for a
// whole course.
export type LibraryMessage =
  | { readonly kind: 'COPIED'; readonly target: string }
  | { readonly kind: 'COPY_FAILED' }
  | { readonly kind: 'REPORTED' }
  | { readonly kind: 'REPORT_FAILED' }
  | { readonly kind: 'BLOCKED'; readonly username: string }

export interface LibraryUiState {
  readonly query: string
  readonly type: LibraryItemType
  // Hides the items the user already copied
  readonly onlyNotAdded: boolean
  // Entries of the last search and the query that found them (the field may
  // have changed since)
  readonly entries: readonly LibraryEntry[]
  readonly searchedQuery: string
  readonly relatedExpanded: boolean
  readonly isSearching: boolean
  // false until the first search: the screen explains what can be searched
  readonly hasSearched: boolean
  readonly searchFailed: boolean
  readonly isCopying: boolean
  readonly message: LibraryMessage | null
}

const INITIAL: LibraryUiState = {
  query: '',
  type: 'COURSE',
  onlyNotAdded: false,
  entries: [],
  searchedQuery: '',
  relatedExpanded: false,
  isSearching: false,
  hasSearched: false,
  searchFailed: false,
  isCopying: false,
  message: null,
}

const collator = new Intl.Collator('fr')

// Search in what the other users shared, and copy it, like LibraryViewModel.kt
export function useLibraryViewModel(userId: string) {
  const container = useAppContainer()
  const {
    libraryRepository,
    yearRepository,
    recentColorRepository,
    reportRepository,
    blockRepository,
  } = container
  const actions = useMemo(
    () => ({
      copy: new CopyLibraryUseCases(libraryRepository, container),
      addYear: new AddYearUseCase(yearRepository),
      getRecentColors: new GetRecentColorsUseCase(recentColorRepository),
      addRecentColor: new AddRecentColorUseCase(recentColorRepository),
      report: new ReportLibraryEntryUseCase(reportRepository),
      observeBlocked: new ObserveBlockedUsersUseCase(blockRepository),
      block: new BlockAuthorUseCase(blockRepository),
    }),
    [
      container,
      libraryRepository,
      yearRepository,
      recentColorRepository,
      reportRepository,
      blockRepository,
    ],
  )
  const [state, setState] = useState(INITIAL)
  const [courses, setCourses] = useState<readonly Course[]>([])
  const [chapters, setChapters] = useState<readonly Chapter[]>([])
  const [definitions, setDefinitions] = useState<readonly Definition[]>([])
  const [flashcards, setFlashcards] = useState<readonly Flashcard[]>([])
  const [years, setYears] = useState<readonly StudyYear[]>([])
  const [blocked, setBlocked] = useState<readonly BlockedUser[]>([])
  const [recentColors, setRecentColors] = useState(() => actions.getRecentColors.execute())
  // Only the answer of the last search counts
  const searchId = useRef(0)
  const copying = useRef(false)

  useEffect(
    () => container.courseRepository.observeCourses(userId, setCourses),
    [container, userId],
  )
  useEffect(
    () => container.chapterRepository.observeChapters(userId, setChapters),
    [container, userId],
  )
  useEffect(
    () => container.definitionRepository.observeDefinitions(userId, setDefinitions),
    [container, userId],
  )
  useEffect(
    () => container.flashcardRepository.observeFlashcards(userId, setFlashcards),
    [container, userId],
  )
  useEffect(() => yearRepository.observeYears(userId, setYears), [yearRepository, userId])
  useEffect(() => actions.observeBlocked.execute(userId, setBlocked), [actions, userId])

  // Arranged again whenever the user copies or deletes something, so a copied
  // item turns into "already added" right away, and whenever an author is
  // blocked, so their items disappear at once
  const results = useMemo(
    (): LibrarySearchResults =>
      arrangeLibraryResults(
        state.entries,
        state.searchedQuery,
        addedSources(courses, chapters, definitions, flashcards),
        state.onlyNotAdded,
        new Set(blocked.map((it) => it.userId)),
      ),
    [
      state.entries,
      state.searchedQuery,
      state.onlyNotAdded,
      courses,
      chapters,
      definitions,
      flashcards,
      blocked,
    ],
  )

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

  const search = async (query: string, type: LibraryItemType) => {
    const id = ++searchId.current
    setState((s) => ({ ...s, isSearching: true, searchFailed: false, message: null }))
    const result = await searchLibrary(libraryRepository, userId, query, type)
    if (id !== searchId.current) return
    setState((s) => ({
      ...s,
      entries: result.ok ? result.value : [],
      searchedQuery: query,
      relatedExpanded: false,
      isSearching: false,
      hasSearched: true,
      searchFailed: !result.ok,
    }))
  }

  // One copy at a time
  const copy = async (target: string, action: () => Promise<LibraryResultOf<string>>) => {
    if (copying.current) return null
    copying.current = true
    setState((s) => ({ ...s, isCopying: true, message: null }))
    const result = await action()
    copying.current = false
    setState((s) => ({
      ...s,
      isCopying: false,
      message: result.ok ? { kind: 'COPIED', target } : { kind: 'COPY_FAILED' },
    }))
    return result.ok ? result.value : null
  }

  return {
    state,
    results,
    copyTargets,
    years,
    recentColors,
    onQueryChange: (query: string) => setState((s) => ({ ...s, query })),
    onTypeChange: (type: LibraryItemType) => {
      setState((s) => ({ ...s, type }))
      if (state.hasSearched) void search(state.query, type)
    },
    onOnlyNotAddedChange: (onlyNotAdded: boolean) => setState((s) => ({ ...s, onlyNotAdded })),
    onRelatedExpandedChange: (relatedExpanded: boolean) =>
      setState((s) => ({ ...s, relatedExpanded })),
    search: () => void search(state.query, state.type),
    suggestedPlace: (entry: LibraryEntry): YearPlace => matchYearPlace(years, entry),
    addYear: async (draft: YearChanges): Promise<StudyYear> => {
      actions.addRecentColor.execute(draft.color)
      setRecentColors(actions.getRecentColors.execute())
      return actions.addYear.execute(userId, draft)
    },
    // The id of the new course, to open it; null when the copy failed
    copyCourse: (entry: LibraryEntry, place: YearPlace) =>
      copy('', () => actions.copy.copyCourse(userId, entry.itemId, place)),
    copyChapter: (entry: LibraryEntry, target: Course) =>
      void copy(target.name, () => actions.copy.copyChapter(userId, entry.itemId, target.id)),
    copyDefinition: (entry: LibraryEntry, target: Chapter) =>
      void copy(target.title, () => actions.copy.copyDefinition(userId, entry.itemId, target.id)),
    copyFlashcard: (entry: LibraryEntry, target: Chapter) =>
      void copy(target.title, () => actions.copy.copyFlashcard(userId, entry.itemId, target.id)),
    // Saved in the Firestore cache right away, sent once online
    report: async (
      entry: LibraryEntry,
      target: ReportTarget,
      reason: ReportReason,
      comment: string,
    ) => {
      const sent = await actions.report.execute(userId, entry, target, reason, comment)
      setState((s) => ({ ...s, message: { kind: sent ? 'REPORTED' : 'REPORT_FAILED' } }))
    },
    blockAuthor: async (entry: LibraryEntry) => {
      if (await actions.block.execute(userId, entry.ownerId, entry.author)) {
        setState((s) => ({ ...s, message: { kind: 'BLOCKED', username: entry.author } }))
      }
    },
  }
}
