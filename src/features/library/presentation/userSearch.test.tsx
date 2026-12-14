import { screen } from '@testing-library/react'
import { testLibraryEntry } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { FakeLibraryRepository, type SharedData } from '../../../test/FakeLibraryRepository'
import { renderApp } from '../../../test/renderApp'
import { searchAuthors } from '../domain/usecases/AuthorUseCases'
import { libraryKeywords } from '../domain/usecases/libraryKeywords'

const shared = (ownerId: string, author: string, title: string, school = '') => ({
  ownerId,
  entry: testLibraryEntry({
    id: `course-${title}`,
    itemId: title,
    title,
    author,
    school,
    promo: '',
    keywords: libraryKeywords([title, author, school]),
  }),
})

const data: SharedData = {
  entries: [
    shared('lucie', 'Lucie', 'Semi-conducteurs', 'ISEN'),
    shared('lucie', 'Lucie', 'Analyse', 'ISEN'),
    shared('luc', 'Luc_B', 'Physique'),
    // Found by its title, not by its author: not a user match
    shared('paul', 'Paul', 'Lucioles'),
  ],
  courses: [],
}

test('users are found once each by their username, sorted', async () => {
  const result = await searchAuthors(new FakeLibraryRepository(data), 'user-1', 'luc')
  expect(result.ok && result.value.map((it) => it.username)).toEqual(['Luc_B', 'Lucie'])
})

test('the users filter lists the matching users and opens their page', async () => {
  const { user } = renderApp({ path: '/library', user: testUser(), shared: data })
  await user.click(await screen.findByRole('radio', { name: 'Utilisateurs' }))
  expect(screen.getByText(/Tape le nom d’utilisateur de quelqu’un/)).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Pas encore ajoutés' })).not.toBeInTheDocument()

  await user.type(screen.getByRole('searchbox'), 'luc{Enter}')
  expect(await screen.findByRole('link', { name: /Lucie/ })).toHaveTextContent('LucieISEN')
  expect(screen.getByRole('link', { name: /Luc_B/ })).toBeInTheDocument()
  expect(screen.queryByRole('link', { name: /Paul/ })).not.toBeInTheDocument()

  await user.click(screen.getByRole('link', { name: /Lucie/ }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Lucie' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/users/lucie')
})

test('blocked users are left out, and an unknown name says so', async () => {
  const { user } = renderApp({
    path: '/library',
    user: testUser(),
    shared: data,
    blocks: [{ id: 'b', userId: 'lucie', username: 'Lucie', blockedAt: 1 }],
  })
  await user.click(await screen.findByRole('radio', { name: 'Utilisateurs' }))
  await user.type(screen.getByRole('searchbox'), 'lucie{Enter}')
  expect(await screen.findByText('Aucun utilisateur ne partage sous ce nom')).toBeInTheDocument()
})
