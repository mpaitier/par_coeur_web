import type { Course } from '../features/course/domain/entities/Course'
import type { StudyYear } from '../features/year/domain/entities/StudyYear'

export const testYear = (overrides: Partial<StudyYear> = {}): StudyYear => ({
  id: 'year-1',
  level: 'FIRST',
  naming: 'DEGREE',
  color: -12627531,
  periodType: 'SEMESTER',
  createdAt: 1,
  ...overrides,
})

export const testCourse = (overrides: Partial<Course> = {}): Course => ({
  id: 'course-1',
  name: 'Électronique',
  color: -769226,
  yearId: 'year-1',
  period: 1,
  ...overrides,
})
