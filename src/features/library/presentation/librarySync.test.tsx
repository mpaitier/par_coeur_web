import { screen, waitFor } from '@testing-library/react'
import { testChapter, testCourse, testLibraryEntry, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

test('the site rebuilds the library entries of the user, and removes the stale ones', async () => {
  const { libraryEntryRepository, profileRepository } = renderApp({
    user: testUser(),
    years: [testYear()],
    courses: [testCourse({ isPublic: true })],
    chapters: [testChapter({ isShared: true })],
    library: [testLibraryEntry({ id: 'course-deleted', itemId: 'deleted' })],
  })
  profileRepository.setProfile(TEST_USER_ID, { school: 'ISEN', promo: '2026' })
  expect(await screen.findByText('Par cœur')).toBeInTheDocument()

  const entries = () =>
    new Promise<string[]>((resolve) => {
      const stop = libraryEntryRepository.observeEntries(TEST_USER_ID, (list) => {
        resolve(list.map((it) => `${it.id}:${it.author}:${it.school}`))
      })
      stop()
    })
  await waitFor(
    async () =>
      expect(await entries()).toEqual([
        'course-course-1:Marie:ISEN',
        'chapter-chapter-1:Marie:ISEN',
      ]),
    { timeout: 3_000 },
  )
})
