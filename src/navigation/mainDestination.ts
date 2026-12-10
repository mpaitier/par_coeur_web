import { Routes } from './routes'

export type MainDestination = 'courses' | 'calendar' | 'library' | 'settings'

// The main screen a path belongs to: everything inside a course belongs to
// the courses
export function destinationOf(pathname: string): MainDestination {
  if (pathname.startsWith(Routes.calendar)) return 'calendar'
  if (pathname.startsWith(Routes.library)) return 'library'
  if (pathname.startsWith(Routes.settings)) return 'settings'
  return 'courses'
}
