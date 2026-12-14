import { OWNED_COLLECTIONS } from './collections'

test('the account deletion erases the same collections as the app', () => {
  // UserDataDataSource in AppContainer.kt, in any order
  expect([...OWNED_COLLECTIONS].sort()).toEqual(
    [
      'courses',
      'chapters',
      'definitions',
      'progress',
      'flashcards',
      'flashcardProgress',
      'deadlines',
      'years',
      'library',
      'usernames',
      'reports',
      'blocks',
      'follows',
      'feedback',
    ].sort(),
  )
})
