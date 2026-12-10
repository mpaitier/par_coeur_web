import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { todayIso } from '../../../../core/utils/dates'
import { calendarMonths, monthOf } from '../../../../core/utils/monthGrid'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import { ObserveCoursesUseCase } from '../../../course/domain/usecases/CourseUseCases'
import {
  chapterChoices,
  type ChapterChoice,
} from '../../../deadline/presentation/components/chapterChoices'
import type {
  Deadline,
  DeadlineDetails,
  DeadlineForm,
} from '../../../deadline/domain/entities/Deadline'
import {
  AddDeadlineUseCase,
  deadlineDetails,
  detailsByDate,
  UpdateDeadlineUseCase,
} from '../../../deadline/domain/usecases/DeadlineUseCases'

const collator = new Intl.Collator('fr')

export type CalendarUiState =
  | { readonly status: 'LOADING' }
  | {
      readonly status: 'READY'
      // Months from top to bottom, "2027-01"
      readonly months: readonly string[]
      readonly currentMonth: string
      readonly deadlinesByDate: ReadonlyMap<string, readonly DeadlineDetails[]>
      // Every course, by name, for a new deadline
      readonly courses: readonly Course[]
      readonly chaptersByCourse: ReadonlyMap<string, readonly ChapterChoice[]>
    }

// Deadlines of every course, month by month, like CalendarViewModel.kt
export function useCalendarViewModel(userId: string) {
  const { courseRepository, chapterRepository, deadlineRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      observeCourses: new ObserveCoursesUseCase(courseRepository),
      add: new AddDeadlineUseCase(deadlineRepository),
      update: new UpdateDeadlineUseCase(deadlineRepository),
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

  const state = useMemo((): CalendarUiState => {
    if (courses === null || chapters === null || deadlines === null) return { status: 'LOADING' }
    const details = deadlineDetails(deadlines, courses, chapters)
    const currentMonth = monthOf(today)
    return {
      status: 'READY',
      months: calendarMonths(
        currentMonth,
        details.map((it) => monthOf(it.deadline.date)),
      ),
      currentMonth,
      deadlinesByDate: detailsByDate(details),
      courses: [...courses].sort((a, b) => collator.compare(a.name, b.name)),
      chaptersByCourse: new Map(courses.map((it) => [it.id, chapterChoices(it, chapters)])),
    }
  }, [courses, chapters, deadlines, today])

  return {
    state,
    today,
    addDeadline: (courseId: string, form: DeadlineForm) =>
      void actions.add.execute(userId, courseId, form),
    updateDeadline: (id: string, form: DeadlineForm) =>
      void actions.update.execute(userId, id, form),
  }
}
