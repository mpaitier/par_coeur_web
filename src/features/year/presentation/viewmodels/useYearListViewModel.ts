import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { ArgbColor } from '../../../../core/utils/color'
import { PRESET_COLORS } from '../../../../shared/components/presetColors'
import {
  AddRecentColorUseCase,
  GetRecentColorsUseCase,
} from '../../../color/domain/usecases/RecentColorUseCases'
import type { Course } from '../../../course/domain/entities/Course'
import { DeleteCoursesUseCase } from '../../../course/domain/usecases/DeleteCoursesUseCase'
import type { StudyYear } from '../../domain/entities/StudyYear'
import type { YearChanges } from '../../domain/repositories/YearRepository'
import {
  AddYearUseCase,
  DeleteYearUseCase,
  ObserveYearsUseCase,
  UpdateYearUseCase,
} from '../../domain/usecases/YearUseCases'

// A year and the number of courses in each of its periods
export interface YearListItem {
  readonly year: StudyYear
  readonly courseCounts: ReadonlyMap<number, number>
  readonly courseCount: number
}

export interface YearListUiState {
  readonly years: readonly YearListItem[]
  // Courses created before years existed, listed under "no year"
  readonly unplacedCourseCount: number
  readonly isLoading: boolean
}

// Same as YearListViewModel on Android
export function useYearListViewModel(userId: string) {
  const container = useAppContainer()
  const { yearRepository, courseRepository, lastPlaceRepository, recentColorRepository } = container
  const actions = useMemo(
    () => ({
      observeYears: new ObserveYearsUseCase(yearRepository),
      addYear: new AddYearUseCase(yearRepository),
      updateYear: new UpdateYearUseCase(yearRepository, courseRepository),
      deleteYear: new DeleteYearUseCase(
        yearRepository,
        courseRepository,
        new DeleteCoursesUseCase(container),
        lastPlaceRepository,
      ),
      getRecentColors: new GetRecentColorsUseCase(recentColorRepository),
      addRecentColor: new AddRecentColorUseCase(recentColorRepository),
    }),
    [container, yearRepository, courseRepository, lastPlaceRepository, recentColorRepository],
  )
  const [years, setYears] = useState<readonly StudyYear[] | null>(null)
  const [courses, setCourses] = useState<readonly Course[] | null>(null)
  const [recentColors, setRecentColors] = useState(() => actions.getRecentColors.execute())

  useEffect(() => actions.observeYears.execute(userId, setYears), [actions, userId])
  useEffect(() => courseRepository.observeCourses(userId, setCourses), [courseRepository, userId])

  const state = useMemo((): YearListUiState => {
    if (years === null || courses === null) {
      return { years: [], unplacedCourseCount: 0, isLoading: true }
    }
    const counts = new Map<string, Map<number, number>>()
    for (const course of courses) {
      const byPeriod = counts.get(course.yearId) ?? new Map<number, number>()
      byPeriod.set(course.period, (byPeriod.get(course.period) ?? 0) + 1)
      counts.set(course.yearId, byPeriod)
    }
    return {
      years: years.map((year) => {
        const courseCounts = counts.get(year.id) ?? new Map<number, number>()
        const courseCount = [...courseCounts.values()].reduce((sum, count) => sum + count, 0)
        return { year, courseCounts, courseCount }
      }),
      unplacedCourseCount: courses.filter((course) => course.yearId === '').length,
      isLoading: false,
    }
  }, [years, courses])

  const rememberColor = (color: ArgbColor) => {
    actions.addRecentColor.execute(color)
    setRecentColors(actions.getRecentColors.execute())
  }

  return {
    state,
    recentColors,
    // Each new year starts with a different preset color
    nextColor: PRESET_COLORS[state.years.length % PRESET_COLORS.length] as ArgbColor,
    addYear: async (draft: YearChanges) => {
      rememberColor(draft.color)
      await actions.addYear.execute(userId, draft)
    },
    updateYear: async (id: string, draft: YearChanges) => {
      rememberColor(draft.color)
      await actions.updateYear.execute(userId, id, draft)
    },
    deleteYear: (id: string): Promise<void> => actions.deleteYear.execute(userId, id),
  }
}
