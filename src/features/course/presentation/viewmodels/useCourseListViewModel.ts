import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { ArgbColor } from '../../../../core/utils/color'
import { todayIso } from '../../../../core/utils/dates'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import {
  AddRecentColorUseCase,
  GetRecentColorsUseCase,
} from '../../../color/domain/usecases/RecentColorUseCases'
import type { Deadline } from '../../../deadline/domain/entities/Deadline'
import { nextDeadlines } from '../../../deadline/domain/usecases/NextDeadlines'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import {
  EMPTY_STATS,
  learnedChaptersByCourse,
  reviewStatsByChapter,
  reviewStatsByCourse,
  type ReviewStats,
} from '../../../learning/domain/usecases/reviewStats'
import {
  EMPTY_PROGRESS,
  type LearningProgress,
} from '../../../learning/domain/entities/LearningLevel'
import type { StudyYear, YearPlace } from '../../../year/domain/entities/StudyYear'
import type { YearChanges } from '../../../year/domain/repositories/YearRepository'
import { AddYearUseCase, ObserveYearsUseCase } from '../../../year/domain/usecases/YearUseCases'
import type { Course } from '../../domain/entities/Course'
import { coursesProgress } from '../../domain/usecases/CourseProgress'
import {
  AddCourseUseCase,
  MoveCourseUseCase,
  ObserveCoursesUseCase,
  TeacherUseCases,
  UpdateCourseUseCase,
  type CourseDraft,
} from '../../domain/usecases/CourseUseCases'
import { DeleteCoursesUseCase } from '../../domain/usecases/DeleteCoursesUseCase'

export interface CourseListItem {
  readonly course: Course
  readonly progress: LearningProgress
  readonly nextDeadline: Deadline | undefined
  readonly stats: ReviewStats
  // Chapters fully learned, out of those with something to learn
  readonly learnedChapters: LearningProgress
}

export type CourseListUiState =
  | { readonly status: 'LOADING' }
  // The year was deleted, or the address is wrong
  | { readonly status: 'NOT_FOUND' }
  | {
      readonly status: 'READY'
      // null for the courses of no year
      readonly year: StudyYear | null
      // Every year of the user, to move a course to another one
      readonly years: readonly StudyYear[]
      readonly courses: readonly CourseListItem[]
    }

// Same as CourseListViewModel on Android, for one period of a year
export function useCourseListViewModel(userId: string, place: YearPlace) {
  const container = useAppContainer()
  const {
    yearRepository,
    courseRepository,
    chapterRepository,
    definitionRepository,
    flashcardRepository,
    deadlineRepository,
    recentColorRepository,
  } = container
  const actions = useMemo(
    () => ({
      observeYears: new ObserveYearsUseCase(yearRepository),
      observeCourses: new ObserveCoursesUseCase(courseRepository),
      addYear: new AddYearUseCase(yearRepository),
      addCourse: new AddCourseUseCase(courseRepository),
      updateCourse: new UpdateCourseUseCase(courseRepository),
      moveCourse: new MoveCourseUseCase(courseRepository),
      deleteCourses: new DeleteCoursesUseCase(container),
      teachers: new TeacherUseCases(courseRepository, chapterRepository),
      getRecentColors: new GetRecentColorsUseCase(recentColorRepository),
      addRecentColor: new AddRecentColorUseCase(recentColorRepository),
    }),
    [container, yearRepository, courseRepository, chapterRepository, recentColorRepository],
  )
  const [years, setYears] = useState<readonly StudyYear[] | null>(null)
  const [courses, setCourses] = useState<readonly Course[] | null>(null)
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null)
  const [definitions, setDefinitions] = useState<readonly Definition[] | null>(null)
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)
  const [deadlines, setDeadlines] = useState<readonly Deadline[] | null>(null)
  const [recentColors, setRecentColors] = useState(() => actions.getRecentColors.execute())
  // Read once: the countdowns do not change while the page is open
  const [today] = useState(todayIso)

  useEffect(() => actions.observeYears.execute(userId, setYears), [actions, userId])
  useEffect(() => actions.observeCourses.execute(userId, setCourses), [actions, userId])
  useEffect(
    () => chapterRepository.observeChapters(userId, setChapters),
    [chapterRepository, userId],
  )
  useEffect(
    () => definitionRepository.observeDefinitions(userId, setDefinitions),
    [definitionRepository, userId],
  )
  useEffect(
    () => flashcardRepository.observeFlashcards(userId, setFlashcards),
    [flashcardRepository, userId],
  )
  useEffect(
    () => deadlineRepository.observeDeadlines(userId, setDeadlines),
    [deadlineRepository, userId],
  )

  const state = useMemo((): CourseListUiState => {
    if (years === null || courses === null) return { status: 'LOADING' }
    const year = place.yearId === '' ? null : years.find((it) => it.id === place.yearId)
    if (year === undefined) return { status: 'NOT_FOUND' }
    const progress = coursesProgress(chapters ?? [], definitions ?? [])
    const next = nextDeadlines(deadlines ?? [], today)
    // All at once: with the definitions alone, a course could look learned until
    // its flashcards come
    const loaded = chapters !== null && definitions !== null && flashcards !== null
    const stats = loaded
      ? reviewStatsByCourse(chapters, definitions, flashcards)
      : new Map<string, ReviewStats>()
    const learnedChapters = loaded
      ? learnedChaptersByCourse(chapters, reviewStatsByChapter(definitions, flashcards))
      : new Map<string, LearningProgress>()
    const inPlace = (course: Course) =>
      place.yearId === ''
        ? course.yearId === ''
        : course.yearId === place.yearId && course.period === place.period
    return {
      status: 'READY',
      year,
      years,
      courses: courses.filter(inPlace).map((course) => ({
        course,
        progress: progress.get(course.id) ?? EMPTY_PROGRESS,
        nextDeadline: next.get(course.id),
        stats: stats.get(course.id) ?? EMPTY_STATS,
        learnedChapters: learnedChapters.get(course.id) ?? EMPTY_PROGRESS,
      })),
    }
  }, [
    years,
    courses,
    chapters,
    definitions,
    flashcards,
    deadlines,
    today,
    place.yearId,
    place.period,
  ])

  const rememberColor = (color: ArgbColor) => {
    actions.addRecentColor.execute(color)
    setRecentColors(actions.getRecentColors.execute())
  }
  const allYears = state.status === 'READY' ? state.years : []

  return {
    state,
    recentColors,
    today,
    addCourse: async (draft: CourseDraft): Promise<Course | null> => {
      rememberColor(draft.color)
      return actions.addCourse.execute(userId, draft, place)
    },
    updateCourse: async (id: string, draft: CourseDraft) => {
      rememberColor(draft.color)
      await actions.updateCourse.execute(userId, id, draft)
    },
    moveCourse: (id: string, target: YearPlace) =>
      actions.moveCourse.execute(userId, id, target, allYears),
    // A year created from the move dialog, selected there once saved
    addYear: async (draft: YearChanges): Promise<StudyYear> => {
      rememberColor(draft.color)
      return actions.addYear.execute(userId, draft)
    },
    deleteCourse: (id: string) => actions.deleteCourses.execute(userId, new Set([id])),
    addTeacher: (courseId: string, name: string) => actions.teachers.add(userId, courseId, name),
    renameTeacher: (courseId: string, teacherId: string, name: string) =>
      actions.teachers.rename(userId, courseId, teacherId, name),
    removeTeacher: (courseId: string, teacherId: string) =>
      actions.teachers.remove(userId, courseId, teacherId),
  }
}
