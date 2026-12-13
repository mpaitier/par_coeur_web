import { screen, within } from '@testing-library/react'
import { testLibraryEntry } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import type { SharedData } from '../../../test/FakeLibraryRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'
import { libraryKeywords } from '../../library/domain/usecases/libraryKeywords'

const shared: SharedData = {
  entries: [
    {
      ownerId: 'lucie',
      entry: testLibraryEntry({
        id: 'course-sc',
        itemId: 'sc',
        title: 'Semi-conducteurs',
        author: 'Lucie',
        keywords: libraryKeywords(['Semi-conducteurs', 'Lucie']),
      }),
    },
  ],
  courses: [],
}

const searchSemi = async (user: ReturnType<typeof renderApp>['user']) => {
  await user.type(await screen.findByRole('searchbox'), 'semi')
  await user.click(screen.getByRole('button', { name: 'Rechercher' }))
  return screen.findByRole('article', { name: 'Semi-conducteurs' })
}

test('a library result is reported with a reason and a comment', async () => {
  const { user, stores } = renderApp({ path: '/library', user: testUser(), shared })
  const card = await searchSemi(user)
  await user.click(
    within(card).getByRole('button', { name: 'Plus d’actions pour Semi-conducteurs' }),
  )
  await user.click(screen.getByRole('menuitem', { name: 'Signaler ce contenu' }))

  const dialog = screen.getByRole('dialog', { name: 'Signaler ce contenu' })
  const send = within(dialog).getByRole('button', { name: 'Signaler' })
  expect(send).toBeDisabled()
  await user.click(within(dialog).getByRole('radio', { name: 'Autre chose' }))
  expect(within(dialog).getByLabelText('Explique en quelques mots')).toBeInTheDocument()
  expect(send).toBeDisabled()
  await user.type(within(dialog).getByLabelText('Explique en quelques mots'), 'Copie d’un manuel')
  await user.click(send)

  expect(await screen.findByText('Signalement envoyé, merci.')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await stores.reports.getAll(TEST_USER_ID)).toEqual([
    expect.objectContaining({
      target: 'CONTENT',
      reason: 'OTHER',
      comment: 'Copie d’un manuel',
      reportedUserId: 'lucie',
      reportedUsername: 'Lucie',
      itemType: 'COURSE',
      itemId: 'sc',
      title: 'Semi-conducteurs',
    }),
  ])
})

test('the author of a result is reported under their username', async () => {
  const { user, stores } = renderApp({ path: '/library', user: testUser(), shared })
  const card = await searchSemi(user)
  await user.click(
    within(card).getByRole('button', { name: 'Plus d’actions pour Semi-conducteurs' }),
  )
  await user.click(screen.getByRole('menuitem', { name: 'Signaler l’auteur' }))

  const dialog = screen.getByRole('dialog', { name: 'Signaler cet auteur' })
  expect(within(dialog).getByText('Lucie')).toBeInTheDocument()
  await user.click(
    within(dialog).getByRole('radio', { name: 'Insultes, harcèlement ou propos haineux' }),
  )
  await user.click(within(dialog).getByRole('button', { name: 'Signaler' }))

  expect(await screen.findByText('Signalement envoyé, merci.')).toBeInTheDocument()
  expect(await stores.reports.getAll(TEST_USER_ID)).toEqual([
    expect.objectContaining({ target: 'AUTHOR', reason: 'HARASSMENT', comment: '' }),
  ])
})

test('an old entry without the id of its author only reports the content', async () => {
  const { user } = renderApp({
    path: '/library',
    user: testUser(),
    shared: { ...shared, entries: [{ ...shared.entries[0]!, ownerId: '' }] },
  })
  const card = await searchSemi(user)
  await user.click(
    within(card).getByRole('button', { name: 'Plus d’actions pour Semi-conducteurs' }),
  )
  expect(screen.getByRole('menuitem', { name: 'Signaler ce contenu' })).toBeInTheDocument()
  expect(screen.queryByRole('menuitem', { name: 'Signaler l’auteur' })).not.toBeInTheDocument()
})
