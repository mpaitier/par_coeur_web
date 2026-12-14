import { Routes } from './routes'

export type MainDestination = 'courses' | 'calendar' | 'library' | 'settings'

// The main screen a path belongs to: everything inside a course belongs to
// the courses, the user pages to the library, the terms opened from the
// settings to the settings
export function destinationOf(pathname: string): MainDestination {
  if (pathname.startsWith(Routes.calendar)) return 'calendar'
  if (pathname.startsWith(Routes.library) || pathname.startsWith('/users/')) return 'library'
  if (pathname.startsWith(Routes.settings) || pathname === Routes.terms) return 'settings'
  return 'courses'
}
