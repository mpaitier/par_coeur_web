import type { YearPlace } from '../features/year/domain/entities/StudyYear'

// Paths of the screens, in one place
export const Routes = {
  home: '/accueil',
  signIn: '/sign-in',
  signUp: '/sign-up',
  profileSetup: '/profile-setup',
  // Terms of use to accept, before the profile step and the site
  termsAcceptance: '/terms-acceptance',
  // Courses of a period, or of no year
  coursesOfPeriod: '/years/:yearId/:period',
  unplacedCourses: '/unplaced',
  // A course and its chapters
  course: '/courses/:courseId',
  courseDeadlines: '/courses/:courseId/deadlines',
  calendar: '/calendar',
  settings: '/settings',
  // Terms of use already accepted, opened from the settings
  terms: '/terms',
  library: '/library',
  // What one user shares: ?course=id opens one of their courses, &chapter=id
  // one of its chapters
  author: '/users/:ownerId',
  // A chapter and its definitions
  chapter: '/chapters/:chapterId',
  // A list pasted or read from a file, added to a chapter; ?kind=flashcards
  // starts with the flashcards
  chapterImport: '/chapters/:chapterId/import',
  definition: '/definitions/:definitionId',
  flashcard: '/flashcards/:flashcardId',
  // A series of exercises: ?ids=a,b,c&i=0
  exercise: '/exercise',
  // A round of flashcards, same parameters
  flashcardTraining: '/flashcard-training',
  // How to delete an account, readable without being signed in (Play Store)
  accountDeletion: '/suppression-compte',
  // Privacy policy, readable without being signed in (Play Store)
  privacyPolicy: '/confidentialite',
} as const

// The static page that presents the site to visitors and search engines
// (landing/index.html), outside the router: opened with a plain link. Its
// links open the home of the app for someone signed in.
export const LANDING_PATH = '/'

// A tab of the settings, the first one without a parameter
export const settingsTabPath = (tab: string): string =>
  `${Routes.settings}?${new URLSearchParams({ tab }).toString()}`

// The help tab of the settings, whose privacy part holds the blocked authors,
// the terms of use and the privacy policy
export const privacyTabPath = settingsTabPath('help')

export const authorPath = (
  ownerId: string,
  courseId: string | null = null,
  chapterId: string | null = null,
): string => {
  const path = `/users/${encodeURIComponent(ownerId)}`
  if (courseId === null) return path
  const params = new URLSearchParams({ course: courseId })
  if (chapterId !== null) params.set('chapter', chapterId)
  return `${path}?${params.toString()}`
}

export const coursesPath = (place: YearPlace): string =>
  place.yearId === ''
    ? Routes.unplacedCourses
    : `/years/${encodeURIComponent(place.yearId)}/${place.period}`

export const coursePath = (courseId: string): string => `/courses/${encodeURIComponent(courseId)}`

export const courseDeadlinesPath = (courseId: string): string => `${coursePath(courseId)}/deadlines`

export const chapterPath = (chapterId: string): string =>
  `/chapters/${encodeURIComponent(chapterId)}`

export const chapterImportPath = (chapterId: string, flashcards = false): string =>
  `${chapterPath(chapterId)}/import${flashcards ? '?kind=flashcards' : ''}`

export const definitionPath = (definitionId: string): string =>
  `/definitions/${encodeURIComponent(definitionId)}`

// The series is in the address, so a reload goes on from the same definition
export const exercisePath = (definitionIds: readonly string[], index = 0): string =>
  `/exercise?${new URLSearchParams({ ids: definitionIds.join(','), i: String(index) }).toString()}`

// Where to go back after an exercise, kept in the history entry
export interface ExerciseState {
  readonly from?: string
}

export const flashcardPath = (flashcardId: string): string =>
  `/flashcards/${encodeURIComponent(flashcardId)}`

export const flashcardTrainingPath = (flashcardIds: readonly string[], index = 0): string =>
  `/flashcard-training?${new URLSearchParams({ ids: flashcardIds.join(','), i: String(index) }).toString()}`

// A chapter opened on one of its tabs
export const chapterTabPath = (chapterId: string, tab: 'definitions' | 'flashcards'): string =>
  tab === 'definitions' ? chapterPath(chapterId) : `${chapterPath(chapterId)}?tab=flashcards`
