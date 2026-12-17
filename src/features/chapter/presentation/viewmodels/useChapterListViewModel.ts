import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { todayIso } from '../../../../core/utils/dates'
import type { ChapterSortOrder, Course } from '../../../course/domain/entities/Course'
import {
  ObserveCoursesUseCase,
  TeacherUseCases,
} from '../../../course/domain/usecases/CourseUseCases'
import type { Deadline } from '../../../deadline/domain/entities/Deadline'
import { upcomingDeadlines } from '../../../deadline/domain/usecases/NextDeadlines'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import {
  EMPTY_STATS,
  reviewStatsByChapter,
  type ReviewStats,
} from '../../../learning/domain/usecases/reviewStats'
import {
  EMPTY_PROGRESS,
  type LearningProgress,
} from '../../../learning/domain/entities/LearningLevel'
import type { Chapter } from '../../domain/entities/Chapter'
import {
  chapterNumbers,
  chaptersProgress,
  moveInOrder,
  sortChapters,
} from '../../domain/usecases/ChapterOrder'
import {
  AddChapterUseCase,
  RenameChapterUseCase,
  ReorderChaptersUseCase,
  SetChapterTeachersUseCase,
} from '../../domain/usecases/ChapterUseCases'
import { DeleteChaptersUseCase } from '../../domain/usecases/DeleteChaptersUseCase'

export interface ChapterListItem {
  readonly chapter: Chapter
  // undefined when the course does not number its chapters
  readonly number: number | undefined
  readonly progress: LearningProgress
  // Names of the course teachers chosen for the chapter
  readonly teacherNames: readonly string[]
  // Flashcards learned and last review
  readonly stats: ReviewStats
}

export type ChapterListUiState =
  | { readonly status: 'LOADING' }
  | { readonly status: 'NOT_FOUND' }
  | {
      readonly status: 'READY'
      readonly course: Course
      readonly chapters: readonly ChapterListItem[]
      // Upcoming deadlines of the course, the closest first
      readonly deadlines: readonly Deadline[]
      // Not null while the user reorders the chapters, in the order being built
      readonly reorder: readonly Chapter[] | null
      // Definitions of every chapter of the course, for the exercises
      readonly definitions: readonly Definition[]
      readonly flashcards: readonly Flashcard[]
    }

// Same as ChapterListViewModel on Android
export function useChapterListViewModel(userId: string, courseId: string) {
  const container = useAppContainer()
  const {
    courseRepository,
    chapterRepository,
    definitionRepository,
    flashcardRepository,
    deadlineRepository,
  } = container
  const actions = useMemo(
    () => ({
      observeCourses: new ObserveCoursesUseCase(courseRepository),
      addChapter: new AddChapterUseCase(chapterRepository, courseRepository),
      renameChapter: new RenameChapterUseCase(chapterRepository),
      reorderChapters: new ReorderChaptersUseCase(chapterRepository, courseRepository),
      setChapterTeachers: new SetChapterTeachersUseCase(chapterRepository),
      deleteChapters: new DeleteChaptersUseCase(container),
      teachers: new TeacherUseCases(courseRepository, chapterRepository),
    }),
    [container, courseRepository, chapterRepository],
  )
  const [courses, setCourses] = useState<readonly Course[] | null>(null)
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null)
  const [definitions, setDefinitions] = useState<readonly Definition[] | null>(null)
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)
  const [deadlines, setDeadlines] = useState<readonly Deadline[] | null>(null)
  // Ids in the order chosen so far, null outside reorder mode
  const [reorderIds, setReorderIds] = useState<readonly string[] | null>(null)
  const [today] = useState(todayIso)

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

  const state = useMemo((): ChapterListUiState => {
    if (courses === null || chapters === null) return { status: 'LOADING' }
    const course = courses.find((it) => it.id === courseId)
    if (!course) return { status: 'NOT_FOUND' }
    const ofCourse = chapters.filter((it) => it.courseId === courseId)
    const numbers = course.numberedChapters ? chapterNumbers(ofCourse) : new Map<string, number>()
    const progress = chaptersProgress(definitions ?? [])
    const stats = reviewStatsByChapter(definitions ?? [], flashcards ?? [])
    const teacherNames = new Map(course.teachers.map((it) => [it.id, it.name]))
    const byId = new Map(ofCourse.map((it) => [it.id, it]))
    const chapterIds = new Set(ofCourse.map((it) => it.id))
    return {
      status: 'READY',
      course,
      chapters: sortChapters(ofCourse, course.chapterSortOrder).map((chapter) => ({
        chapter,
        number: numbers.get(chapter.id),
        progress: progress.get(chapter.id) ?? EMPTY_PROGRESS,
        teacherNames: chapter.teacherIds.flatMap((id) => {
          const name = teacherNames.get(id)
          return name === undefined ? [] : [name]
        }),
        stats: stats.get(chapter.id) ?? EMPTY_STATS,
      })),
      deadlines: upcomingDeadlines(deadlines ?? [], courseId, today),
      definitions: (definitions ?? []).filter((it) => chapterIds.has(it.chapterId)),
      flashcards: (flashcards ?? []).filter((it) => chapterIds.has(it.chapterId)),
      reorder:
        reorderIds?.flatMap((id) => {
          const chapter = byId.get(id)
          return chapter ? [chapter] : []
        }) ?? null,
    }
  }, [courses, chapters, definitions, flashcards, deadlines, today, courseId, reorderIds])

  return {
    state,
    today,
    // Sorting by number first lets the user check and change the order
    setSortOrder: (order: ChapterSortOrder) => {
      if (state.status !== 'READY') return
      if (order === 'NUMBER') {
        setReorderIds(
          sortChapters(
            state.chapters.map((it) => it.chapter),
            'NUMBER',
          ).map((it) => it.id),
        )
      } else {
        void courseRepository.updateChapterSortOrder(userId, courseId, order)
      }
    },
    moveChapter: (id: string, offset: -1 | 1) =>
      setReorderIds((ids) => (ids ? moveInOrder(ids, id, offset) : ids)),
    confirmReorder: () => {
      if (!reorderIds) return
      setReorderIds(null)
      void actions.reorderChapters.execute(userId, courseId, reorderIds)
    },
    cancelReorder: () => setReorderIds(null),
    addChapter: (title: string, teacherIds: readonly string[] = []) =>
      actions.addChapter.execute(userId, courseId, title, '', teacherIds),
    renameChapter: (id: string, title: string) => actions.renameChapter.execute(userId, id, title),
    deleteChapter: (id: string) => actions.deleteChapters.execute(userId, new Set([id])),
    setChapterTeachers: (chapterId: string, teacherIds: readonly string[]) =>
      actions.setChapterTeachers.execute(userId, chapterId, teacherIds),
    addTeacher: (name: string) => actions.teachers.add(userId, courseId, name),
    renameTeacher: (teacherId: string, name: string) =>
      actions.teachers.rename(userId, courseId, teacherId, name),
    removeTeacher: (teacherId: string) => actions.teachers.remove(userId, courseId, teacherId),
  }
}
