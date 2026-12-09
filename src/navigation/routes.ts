import type { YearPlace } from '../features/year/domain/entities/StudyYear'

// Paths of the screens, in one place
export const Routes = {
  home: '/',
  signIn: '/sign-in',
  signUp: '/sign-up',
  profileSetup: '/profile-setup',
  // Courses of a period, or of no year
  coursesOfPeriod: '/years/:yearId/:period',
  unplacedCourses: '/unplaced',
  // A course and its chapters
  course: '/courses/:courseId',
  // A chapter and its definitions
  chapter: '/chapters/:chapterId',
  definition: '/definitions/:definitionId',
} as const

export const coursesPath = (place: YearPlace): string =>
  place.yearId === ''
    ? Routes.unplacedCourses
    : `/years/${encodeURIComponent(place.yearId)}/${place.period}`

export const coursePath = (courseId: string): string => `/courses/${encodeURIComponent(courseId)}`

export const chapterPath = (chapterId: string): string =>
  `/chapters/${encodeURIComponent(chapterId)}`

export const definitionPath = (definitionId: string): string =>
  `/definitions/${encodeURIComponent(definitionId)}`
