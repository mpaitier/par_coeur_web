// Collection names shared with the Android app (AppContainer.kt)
export const USERS = 'users'
// Reserved usernames, one document per username holding the id of its owner
export const USERNAMES = 'usernames'
export const SCHOOLS = 'schools'
export const YEARS = 'years'
export const COURSES = 'courses'
export const CHAPTERS = 'chapters'
export const DEFINITIONS = 'definitions'
export const PROGRESS = 'progress'
export const FLASHCARDS = 'flashcards'
export const FLASHCARD_PROGRESS = 'flashcardProgress'
export const DEADLINES = 'deadlines'
export const LIBRARY = 'library'
// Library items and users reported, reviewed from the Firebase console
export const REPORTS = 'reports'
// Authors each user blocked, private like the deadlines
export const BLOCKS = 'blocks'
// Users each user follows, private too: nobody is told who follows them
export const FOLLOWS = 'follows'
// Bug reports and ideas sent from the settings, sent by e-mail by a function
export const FEEDBACK = 'feedback'

// Collections whose documents carry an ownerId, all erased with the account,
// the same list as UserDataDataSource in AppContainer.kt. A collection only
// written by the app is in it too: the account is the same on both.
export const OWNED_COLLECTIONS = [
  YEARS,
  COURSES,
  CHAPTERS,
  DEFINITIONS,
  PROGRESS,
  FLASHCARDS,
  FLASHCARD_PROGRESS,
  DEADLINES,
  LIBRARY,
  USERNAMES,
  REPORTS,
  BLOCKS,
  FOLLOWS,
  FEEDBACK,
] as const
