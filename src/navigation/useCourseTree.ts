import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../core/di/AppContainer'
import type { Chapter } from '../features/chapter/domain/entities/Chapter'
import type { Course } from '../features/course/domain/entities/Course'
import type { StudyYear } from '../features/year/domain/entities/StudyYear'
import { buildCourseTree, type CourseTree } from './courseTree'

// The years, courses and chapters of the user as a tree, kept up to date
// while the menu is open
export function useCourseTree(userId: string): CourseTree {
  const { yearRepository, courseRepository, chapterRepository } = useAppContainer()
  const [years, setYears] = useState<readonly StudyYear[]>([])
  const [courses, setCourses] = useState<readonly Course[]>([])
  const [chapters, setChapters] = useState<readonly Chapter[]>([])

  useEffect(() => yearRepository.observeYears(userId, setYears), [yearRepository, userId])
  useEffect(() => courseRepository.observeCourses(userId, setCourses), [courseRepository, userId])
  useEffect(
    () => chapterRepository.observeChapters(userId, setChapters),
    [chapterRepository, userId],
  )

  return useMemo(() => buildCourseTree(years, courses, chapters), [years, courses, chapters])
}
