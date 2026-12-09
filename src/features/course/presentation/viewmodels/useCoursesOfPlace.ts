import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { StudyYear, YearPlace } from '../../../year/domain/entities/StudyYear'
import { ObserveYearsUseCase } from '../../../year/domain/usecases/YearUseCases'
import type { Course } from '../../domain/entities/Course'

export type CoursesOfPlaceState =
  | { readonly status: 'LOADING' }
  // The year was deleted, or the address is wrong
  | { readonly status: 'NOT_FOUND' }
  | {
      readonly status: 'READY'
      // null for the courses of no year
      readonly year: StudyYear | null
      readonly courses: readonly Course[]
    }

// Courses of one period, sorted by name, with their year
export function useCoursesOfPlace(userId: string, place: YearPlace): CoursesOfPlaceState {
  const { yearRepository, courseRepository } = useAppContainer()
  const [years, setYears] = useState<readonly StudyYear[] | null>(null)
  const [courses, setCourses] = useState<readonly Course[] | null>(null)

  useEffect(
    () => new ObserveYearsUseCase(yearRepository).execute(userId, setYears),
    [yearRepository, userId],
  )
  useEffect(() => courseRepository.observeCourses(userId, setCourses), [courseRepository, userId])

  return useMemo((): CoursesOfPlaceState => {
    if (years === null || courses === null) return { status: 'LOADING' }
    const inPlace = (course: Course) =>
      place.yearId === ''
        ? course.yearId === ''
        : course.yearId === place.yearId && course.period === place.period
    const sorted = courses
      .filter(inPlace)
      .sort((a, b) => a.name.localeCompare(b.name, 'fr', { sensitivity: 'base' }))
    if (place.yearId === '') return { status: 'READY', year: null, courses: sorted }
    const year = years.find((it) => it.id === place.yearId)
    if (!year) return { status: 'NOT_FOUND' }
    return { status: 'READY', year, courses: sorted }
  }, [years, courses, place.yearId, place.period])
}
