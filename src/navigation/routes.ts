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
} as const

export const coursesPath = (place: YearPlace): string =>
  place.yearId === ''
    ? Routes.unplacedCourses
    : `/years/${encodeURIComponent(place.yearId)}/${place.period}`

export const coursePath = (courseId: string): string => `/courses/${encodeURIComponent(courseId)}`
