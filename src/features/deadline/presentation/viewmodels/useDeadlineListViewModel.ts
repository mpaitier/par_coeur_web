import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { todayIso } from '../../../../core/utils/dates'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import { ObserveCoursesUseCase } from '../../../course/domain/usecases/CourseUseCases'
import type { Deadline, DeadlineForm } from '../../domain/entities/Deadline'
import {
  AddDeadlineUseCase,
  deadlinesOfCourse,
  DeleteDeadlineUseCase,
  UpdateDeadlineUseCase,
} from '../../domain/usecases/DeadlineUseCases'
import { chapterChoices, type ChapterChoice } from '../components/chapterChoices'

export type DeadlineListUiState =
  | { readonly status: 'LOADING' }
  | { readonly status: 'NOT_FOUND' }
  | {
      readonly status: 'READY'
      readonly course: Course
      readonly chapters: readonly ChapterChoice[]
      // Every deadline of the course, from the earliest
      readonly deadlines: readonly Deadline[]
    }

// Deadlines of one course, like DeadlineListViewModel.kt
export function useDeadlineListViewModel(userId: string, courseId: string) {
  const container = useAppContainer()
  const { courseRepository, chapterRepository, deadlineRepository } = container
  const actions = useMemo(
    () => ({
      observeCourses: new ObserveCoursesUseCase(courseRepository),
      add: new AddDeadlineUseCase(deadlineRepository),
      update: new UpdateDeadlineUseCase(deadlineRepository),
      delete: new DeleteDeadlineUseCase(deadlineRepository),
    }),
    [courseRepository, deadlineRepository],
  )
  const [courses, setCourses] = useState<readonly Course[] | null>(null)
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null)
  const [deadlines, setDeadlines] = useState<readonly Deadline[] | null>(null)
  const today = useMemo(() => todayIso(), [])

  useEffect(() => actions.observeCourses.execute(userId, setCourses), [actions, userId])
  useEffect(
    () => chapterRepository.observeChapters(userId, setChapters),
    [chapterRepository, userId],
  )
  useEffect(
    () => deadlineRepository.observeDeadlines(userId, setDeadlines),
    [deadlineRepository, userId],
  )

  const state = useMemo((): DeadlineListUiState => {
    if (courses === null || chapters === null || deadlines === null) return { status: 'LOADING' }
    const course = courses.find((it) => it.id === courseId)
    if (!course) return { status: 'NOT_FOUND' }
    return {
      status: 'READY',
      course,
      chapters: chapterChoices(course, chapters),
      deadlines: deadlinesOfCourse(deadlines, courseId),
    }
  }, [courses, chapters, deadlines, courseId])

  return {
    state,
    today,
    addDeadline: (form: DeadlineForm) => void actions.add.execute(userId, courseId, form),
    updateDeadline: (id: string, form: DeadlineForm) =>
      void actions.update.execute(userId, id, form),
    deleteDeadline: (id: string) => void actions.delete.execute(userId, id),
  }
}
