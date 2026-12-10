import { screen, within } from '@testing-library/react'
import {
  testChapter,
  testCourse,
  testDefinitionText,
  testProgress,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse({ numberedChapters: true })],
  chapters: [testChapter()],
}

test('a chapter card opens the chapter, back goes to the course', async () => {
  const { user } = renderApp({ ...base, path: '/courses/course-1' })
  await user.click(await screen.findByRole('link', { name: '1. Diodes' }))
  expect(await screen.findByText('Aucune définition dans ce chapitre.')).toBeInTheDocument()
  expect(screen.getByRole('heading', { level: 1, name: '1. Diodes' })).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('link', { name: '1. Diodes' })).toBeInTheDocument()
})

test('definitions are listed like a glossary, with their level', async () => {
  renderApp({
    ...base,
    path: '/chapters/chapter-1',
    definitions: [
      testDefinitionText({ id: 'z', term: 'Zener' }),
      testDefinitionText({ id: 'a', term: 'Anode' }),
    ],
    progress: [testProgress({ definitionId: 'z', level: 'LEVEL_2_FEW_BLANKS', practiceDates: [] })],
  })
  const cards = await screen.findAllByRole('article')
  expect(cards.map((it) => it.getAttribute('aria-label'))).toEqual(['Anode', 'Zener'])
  expect(
    within(cards[1]!).getByRole('img', { name: 'Niveau 2 · peu de trous' }),
  ).toBeInTheDocument()
  expect(within(cards[0]!).getByText('Jamais révisée')).toBeInTheDocument()
})

test('several definitions are added one after the other', async () => {
  const { user, definitionRepository } = renderApp({ ...base, path: '/chapters/chapter-1' })
  await user.click(await screen.findByRole('button', { name: 'Nouvelle définition' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle définition' })
  await user.type(within(dialog).getByLabelText('Terme'), 'Anode')
  await user.type(within(dialog).getByLabelText('Définition'), 'Électrode positive.')
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  expect(await within(dialog).findByRole('status')).toHaveTextContent('« Anode » ajoutée')
  expect(within(dialog).getByLabelText('Terme')).toHaveValue('')
  await user.type(within(dialog).getByLabelText('Terme'), 'Cathode')
  await user.type(within(dialog).getByLabelText('Définition'), 'Électrode négative.')
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  await user.click(within(dialog).getByRole('button', { name: 'Terminer' }))

  expect(screen.getAllByRole('article').map((it) => it.getAttribute('aria-label'))).toEqual([
    'Anode',
    'Cathode',
  ])
  expect(await definitionRepository.getDefinitions(TEST_USER_ID)).toHaveLength(2)
})

test('the content of a definition is hidden until clicked', async () => {
  const { user } = renderApp({
    ...base,
    path: '/definitions/definition-1',
    definitions: [testDefinitionText({ content: 'Laisse passer le courant dans un sens.' })],
    progress: [testProgress({ level: 'LEVEL_4', practiceDates: [Date.UTC(2026, 11, 6, 12)] })],
  })
  const toggle = await screen.findByRole('button', { name: 'Cliquer pour afficher la définition' })
  const content = () => screen.getByText('Laisse passer le courant dans un sens.')
  // Blurred and hidden from screen readers
  expect(content()).toHaveAttribute('aria-hidden', 'true')
  await user.click(toggle)
  expect(content()).not.toHaveAttribute('aria-hidden')
  expect(screen.getByText('Niveau 4 · feuille blanche')).toBeInTheDocument()
  expect(screen.getByText('Dernière révision : 6 déc. 2026')).toBeInTheDocument()
})

test('a definition is edited and keeps its level', async () => {
  const { user, definitionRepository } = renderApp({
    ...base,
    path: '/definitions/definition-1',
    definitions: [testDefinitionText()],
    progress: [testProgress({ level: 'LEVEL_3_FEW_BLANKS' })],
  })
  await user.click(await screen.findByRole('button', { name: 'Modifier' }))
  const term = screen.getByLabelText('Terme')
  await user.clear(term)
  await user.type(term, 'Diode PN')
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByRole('heading', { level: 1, name: 'Diode PN' })).toBeInTheDocument()
  expect((await definitionRepository.getDefinitions(TEST_USER_ID))[0]).toMatchObject({
    term: 'Diode PN',
    level: 'LEVEL_3_FEW_BLANKS',
  })
})

test('a deleted definition goes back to its chapter', async () => {
  const { user, definitionRepository } = renderApp({
    ...base,
    path: '/definitions/definition-1',
    definitions: [testDefinitionText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions' }))
  await user.click(screen.getByRole('menuitem', { name: 'Supprimer' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Aucune définition dans ce chapitre.')).toBeInTheDocument()
  expect(await definitionRepository.getDefinitions(TEST_USER_ID)).toEqual([])
})

test('a definition that no longer exists says so', async () => {
  renderApp({ ...base, path: '/definitions/missing' })
  expect(await screen.findByText('Cette définition n’existe plus.')).toBeInTheDocument()
})
