import { screen, within } from '@testing-library/react'
import { testLibraryEntry } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import type { SharedData } from '../../../test/FakeLibraryRepository'
import { renderApp, TEST_USER_ID as U } from '../../../test/renderApp'
import { libraryKeywords } from '../domain/usecases/libraryKeywords'

const shared: SharedData = {
  entries: [
    {
      ownerId: 'lucie',
      entry: testLibraryEntry({
        id: 'course-sc',
        itemId: 'sc',
        title: 'Semi-conducteurs',
        author: 'Lucie_M',
        keywords: libraryKeywords(['Semi-conducteurs', 'Lucie_M']),
      }),
    },
  ],
  courses: [],
}

test('following a user from their page, then unfollowing them', async () => {
  const { user, stores } = renderApp({ path: '/users/lucie', user: testUser(), shared })
  await user.click(await screen.findByRole('button', { name: 'Suivre' }))
  expect(await screen.findByRole('button', { name: 'Suivi' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  expect(await stores.follows.getAll(U)).toEqual([
    expect.objectContaining({ userId: 'lucie', username: 'Lucie_M' }),
  ])

  await user.click(screen.getByRole('button', { name: 'Suivi' }))
  expect(await screen.findByRole('button', { name: 'Suivre' })).toBeInTheDocument()
  expect(await stores.follows.getAll(U)).toEqual([])
})

test('the followed users show when the library opens, and in the users filter', async () => {
  const { user } = renderApp({
    path: '/library',
    user: testUser(),
    shared,
    follows: [{ id: 'f', userId: 'lucie', username: 'Lucie_M', followedAt: 1 }],
  })
  const followed = await screen.findByRole('region', { name: 'Abonnements' })
  expect(within(followed).getByRole('link', { name: 'Lucie_M' })).toHaveAttribute(
    'href',
    '/users/lucie',
  )

  // A search replaces them; the users filter shows them again while the field is empty
  await user.type(screen.getByRole('searchbox'), 'semi{Enter}')
  expect(await screen.findByRole('article', { name: 'Semi-conducteurs' })).toBeInTheDocument()
  expect(screen.queryByRole('region', { name: 'Abonnements' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('radio', { name: 'Utilisateurs' }))
  await user.clear(screen.getByRole('searchbox'))
  expect(await screen.findByRole('region', { name: 'Abonnements' })).toBeInTheDocument()
})

test('the username of a followed user is refreshed when their page opens', async () => {
  const { stores } = renderApp({
    path: '/users/lucie',
    user: testUser(),
    shared,
    follows: [{ id: 'f', userId: 'lucie', username: 'Lucie', followedAt: 1 }],
  })
  expect(await screen.findByRole('button', { name: 'Suivi' })).toBeInTheDocument()
  expect(await stores.follows.getAll(U)).toEqual([
    expect.objectContaining({ userId: 'lucie', username: 'Lucie_M' }),
  ])
})

test('blocking a followed user from their page stops following them', async () => {
  const { user, stores } = renderApp({
    path: '/users/lucie',
    user: testUser(),
    shared,
    follows: [{ id: 'f', userId: 'lucie', username: 'Lucie_M', followedAt: 1 }],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Lucie_M' }))
  await user.click(screen.getByRole('menuitem', { name: 'Bloquer l’auteur' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Bloquer' }))
  expect(await screen.findByText(/Tu as bloqué Lucie_M/)).toBeInTheDocument()
  expect(await stores.follows.getAll(U)).toEqual([])
})
