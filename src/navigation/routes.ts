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
} as const

export const coursesPath = (place: YearPlace): string =>
  place.yearId === ''
    ? Routes.unplacedCourses
    : `/years/${encodeURIComponent(place.yearId)}/${place.period}`
