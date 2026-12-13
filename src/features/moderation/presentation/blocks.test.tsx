import { screen, within } from '@testing-library/react'
import { testLibraryEntry } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import type { SharedData } from '../../../test/FakeLibraryRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'
import { libraryKeywords } from '../../library/domain/usecases/libraryKeywords'

const sharedBy = (ownerId: string, author: string, title: string) => ({
  ownerId,
  entry: testLibraryEntry({
    id: `course-${ownerId}`,
    itemId: ownerId,
    title,
    author,
    keywords: libraryKeywords([title, author]),
  }),
})

const shared: SharedData = {
  entries: [
    sharedBy('lucie', 'Lucie', 'Semi-conducteurs'),
    sharedBy('paul', 'Paul', 'Semi-conducteurs avancés'),
  ],
  courses: [],
}

test('blocking an author hides all their items at once', async () => {
  const { user, stores } = renderApp({ path: '/library', user: testUser(), shared })
  await user.type(await screen.findByRole('searchbox'), 'semi')
  await user.click(screen.getByRole('button', { name: 'Rechercher' }))
  const card = await screen.findByRole('article', { name: 'Semi-conducteurs' })
  await user.click(
    within(card).getByRole('button', { name: 'Plus d’actions pour Semi-conducteurs' }),
  )
  await user.click(screen.getByRole('menuitem', { name: 'Bloquer l’auteur' }))

  const dialog = screen.getByRole('dialog', { name: 'Bloquer Lucie ?' })
  await user.click(within(dialog).getByRole('button', { name: 'Bloquer' }))

  expect(
    await screen.findByText('Lucie est bloqué, ses contenus n’apparaissent plus.'),
  ).toBeVisible()
  expect(screen.queryByRole('article', { name: 'Semi-conducteurs' })).not.toBeInTheDocument()
  expect(screen.getByRole('article', { name: 'Semi-conducteurs avancés' })).toBeInTheDocument()
  expect(await stores.blocks.getAll(TEST_USER_ID)).toEqual([
    expect.objectContaining({ userId: 'lucie', username: 'Lucie' }),
  ])
})

test('the privacy tab lists the blocked authors and unblocks them', async () => {
  const { user, stores } = renderApp({
    path: '/settings?tab=privacy',
    user: testUser(),
    blocks: [
      { id: 'b1', userId: 'paul', username: 'Paul', blockedAt: 1 },
      { id: 'b2', userId: 'lucie', username: 'Lucie', blockedAt: 2 },
    ],
  })
  const section = await screen.findByRole('region', { name: 'Auteurs bloqués' })
  expect(
    within(section)
      .getAllByRole('listitem')
      .map((it) => it.textContent),
  ).toEqual(['LucieDébloquer', 'PaulDébloquer'])
  await user.click(within(section).getByRole('button', { name: 'Débloquer Lucie' }))
  expect(within(section).queryByText('Lucie')).not.toBeInTheDocument()
  expect(await stores.blocks.getAll(TEST_USER_ID)).toEqual([
    expect.objectContaining({ userId: 'paul' }),
  ])
})

test('the privacy tab explains how to block when nobody is', async () => {
  renderApp({ path: '/settings?tab=privacy', user: testUser() })
  expect(await screen.findByText(/Aucun auteur bloqué/)).toBeInTheDocument()
})
