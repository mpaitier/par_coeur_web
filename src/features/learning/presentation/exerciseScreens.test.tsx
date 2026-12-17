import { fireEvent, screen, within } from '@testing-library/react'
import {
  testChapter,
  testCourse,
  testDefinitionText,
  testProgress,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

// Keeps the order of every shuffle: the first important words are hidden
beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0.999999))

const CONTENT = 'Une diode laisse passer le courant.'

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter()],
  definitions: [testDefinitionText({ content: CONTENT })],
}

const progressOf = async (stores: ReturnType<typeof renderApp>['stores']) =>
  (await stores.progress.getAll(TEST_USER_ID))[0]

test('a new definition is practiced by placing words, and goes up a level', async () => {
  const { user, stores } = renderApp({ ...base, path: '/definitions/definition-1' })
  await user.click(await screen.findByRole('button', { name: 'Passer au niveau suivant' }))

  expect(await screen.findByText('Niveau 1 · peu de trous')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Vérifier' })).toBeDisabled()
  const words = screen.getByLabelText('Mots à placer')
  await user.click(within(words).getByRole('button', { name: 'diode' }))
  expect(screen.getByRole('button', { name: 'Trou 1 : diode' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Vérifier' }))

  expect(await screen.findByRole('status')).toHaveTextContent('Réussi !')
  expect(await progressOf(stores)).toMatchObject({ level: 'LEVEL_1_FEW_BLANKS' })
  await user.click(screen.getByRole('button', { name: 'Terminer' }))
  expect(await screen.findByText('Niveau 1 · peu de trous')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/definitions/definition-1')
})

test('a placed word goes back to the list when its blank is clicked', async () => {
  const { user } = renderApp({ ...base, path: '/exercise?ids=definition-1&i=0' })
  const words = await screen.findByLabelText('Mots à placer')
  await user.click(within(words).getByRole('button', { name: 'diode' }))
  expect(within(words).getByRole('button', { name: 'diode' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Trou 1 : diode' }))
  expect(within(words).getByRole('button', { name: 'diode' })).toBeEnabled()
})

test('a failed exercise keeps the level but counts as a practice', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/exercise?ids=definition-1&i=0',
    progress: [testProgress({ level: 'LEVEL_1_MANY_BLANKS' })],
  })
  expect(await screen.findByText('Niveau 2 · peu de trous')).toBeInTheDocument()
  // First letter given: "d" then "iode"
  await user.type(screen.getByLabelText('Trou 1'), 'iote')
  await user.click(screen.getByRole('button', { name: 'Vérifier' }))
  // The wrong answer waits for the verdict of the user before the result
  expect(await screen.findByLabelText('Trou 1 : faux, diote au lieu de diode')).toBeInTheDocument()
  expect(screen.getByText('1 réponse ne correspond pas')).toBeInTheDocument()
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: '✗ Faux' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Pas encore')
  expect(screen.getByLabelText('Trou 1 : faux, diote au lieu de diode')).toBeInTheDocument()
  const progress = await progressOf(stores)
  expect(progress?.level).toBe('LEVEL_1_MANY_BLANKS')
  expect(progress?.practiceDates).toHaveLength(1)

  await user.click(screen.getByRole('button', { name: 'Réessayer' }))
  expect(screen.getByLabelText('Trou 1')).toHaveValue('')
  await user.type(screen.getByLabelText('Trou 1'), 'IODE{Enter}')
  expect(await screen.findByRole('status')).toHaveTextContent('Réussi !')
})

test('wrong answers counted as right by the user pass the exercise', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/exercise?ids=definition-1&i=0',
    progress: [testProgress({ level: 'LEVEL_1_MANY_BLANKS' })],
  })
  expect(await screen.findByText('Niveau 2 · peu de trous')).toBeInTheDocument()
  await user.type(screen.getByLabelText('Trou 1'), 'ioed')
  await user.click(screen.getByRole('button', { name: 'Vérifier' }))

  expect(await screen.findByLabelText('Trou 1 : faux, dioed au lieu de diode')).toBeInTheDocument()
  expect(await progressOf(stores)).toMatchObject({ level: 'LEVEL_1_MANY_BLANKS' })
  await user.click(screen.getByRole('button', { name: '✓ Vrai' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Réussi !')
  expect(await progressOf(stores)).toMatchObject({ level: 'LEVEL_2_FEW_BLANKS' })
  // Once judged, the verdict can no longer change
  expect(screen.queryByRole('button', { name: '✓ Vrai' })).not.toBeInTheDocument()
})

test('trying again after wrong answers records nothing', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/exercise?ids=definition-1&i=0',
    progress: [testProgress({ level: 'LEVEL_1_MANY_BLANKS' })],
  })
  expect(await screen.findByText('Niveau 2 · peu de trous')).toBeInTheDocument()
  await user.type(screen.getByLabelText('Trou 1'), 'ioed')
  await user.click(screen.getByRole('button', { name: 'Vérifier' }))
  await user.click(await screen.findByRole('button', { name: 'Réessayer' }))

  // A new attempt, from empty fields
  expect(await screen.findByLabelText('Trou 1')).toHaveValue('')
  const progress = await progressOf(stores)
  expect(progress?.level).toBe('LEVEL_1_MANY_BLANKS')
  expect(progress?.practiceDates ?? []).toHaveLength(0)
})

test('a blank page with differences waits for the verdict of the user', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/exercise?ids=definition-1&i=0',
    progress: [testProgress({ level: 'LEVEL_3_MANY_BLANKS' })],
  })
  await user.type(
    await screen.findByLabelText('Ta définition'),
    'Une diode laisse passer le courrant.',
  )
  await user.click(screen.getByRole('button', { name: 'Vérifier' }))
  expect(screen.getByText('Différences avec la définition : 1')).toBeInTheDocument()
  expect(screen.getByRole('region', { name: 'Définition attendue' })).toHaveTextContent(CONTENT)
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Je valide' }))
  expect(await screen.findByRole('status')).toHaveTextContent('Réussi !')
  expect((await progressOf(stores))?.level).toBe('LEVEL_4')
})

test('fixing the definition can make a blank page exact', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/exercise?ids=definition-1&i=0',
    progress: [testProgress({ level: 'LEVEL_3_MANY_BLANKS' })],
  })
  await user.type(
    await screen.findByLabelText('Ta définition'),
    'Une diode laisse passer le courant !',
  )
  await user.click(screen.getByRole('button', { name: 'Vérifier' }))
  await user.click(screen.getByRole('button', { name: 'Modifier' }))
  const content = within(screen.getByRole('dialog')).getByLabelText('Définition')
  await user.clear(content)
  await user.type(content, 'Une diode laisse passer le courant !')
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByText('Recopie parfaite, au caractère près !')).toBeInTheDocument()
  expect(await screen.findByRole('status')).toHaveTextContent('Réussi !')
  expect((await progressOf(stores))?.level).toBe('LEVEL_4')
})

test('a series from a chapter ends with its recap', async () => {
  const { user } = renderApp({
    ...base,
    path: '/chapters/chapter-1',
    definitions: [
      testDefinitionText({ id: 'a', term: 'Anode', content: 'Électrode positive.' }),
      testDefinitionText({ id: 'b', term: 'Cathode', content: 'Électrode négative.' }),
    ],
  })
  await user.click(await screen.findByRole('button', { name: 'Exercice' }))
  const dialog = screen.getByRole('dialog', { name: 'Exercice' })
  expect(within(dialog).getByText('Définitions concernées : 2')).toBeInTheDocument()
  // All of them in a random order is chosen at first
  expect(within(dialog).getByRole('radio', { name: 'Toutes' })).toBeChecked()
  expect(within(dialog).getByRole('radio', { name: 'Aléatoire' })).toBeChecked()
  await user.click(within(dialog).getByRole('button', { name: 'Lancer' }))

  expect(await screen.findByText('Définition 1 sur 2')).toBeInTheDocument()
  await user.click(
    within(screen.getByLabelText('Mots à placer')).getByRole('button', { name: 'Électrode' }),
  )
  await user.click(screen.getByRole('button', { name: 'Vérifier' }))
  await user.click(await screen.findByRole('button', { name: 'Définition suivante' }))

  expect(await screen.findByText('Définition 2 sur 2')).toBeInTheDocument()
  await user.click(
    within(screen.getByLabelText('Mots à placer')).getByRole('button', { name: 'Électrode' }),
  )
  await user.click(screen.getByRole('button', { name: 'Vérifier' }))
  await user.click(await screen.findByRole('button', { name: 'Récap' }))
  expect(screen.getByText('Réussies : 2 sur 2')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Terminer' }))
  expect(await screen.findByRole('button', { name: 'Exercice' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/chapters/chapter-1')
})

test('from a course, the chapters and levels filter the definitions', async () => {
  const { user } = renderApp({
    ...base,
    path: '/courses/course-1',
    chapters: [testChapter(), testChapter({ id: 'c2', title: 'Transistors' })],
    definitions: [
      testDefinitionText({ id: 'a' }),
      testDefinitionText({ id: 'b', chapterId: 'c2' }),
      testDefinitionText({ id: 'c', chapterId: 'c2' }),
    ],
    progress: [testProgress({ definitionId: 'c', level: 'LEVEL_4' })],
  })
  await user.click(await screen.findByRole('button', { name: 'Exercice' }))
  const dialog = screen.getByRole('dialog', { name: 'Exercice' })
  expect(within(dialog).getByText('Définitions concernées : 3')).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: 'Diodes' }))
  expect(within(dialog).getByText('Définitions concernées : 2')).toBeInTheDocument()
  // The two handles of the slider: 0 is "Pas commencée", 7 the blank page
  const upTo = within(dialog).getByRole('slider', { name: 'Au niveau' })
  fireEvent.change(upTo, { target: { value: '0' } })
  expect(upTo).toHaveAttribute('aria-valuetext', 'Pas commencée')
  expect(within(dialog).getByText('Définitions concernées : 1')).toBeInTheDocument()
  // The first handle moved past the second one pushes it along
  fireEvent.change(within(dialog).getByRole('slider', { name: 'Du niveau' }), {
    target: { value: '7' },
  })
  expect(upTo).toHaveAttribute('aria-valuetext', 'Niveau 4 · feuille blanche')
  expect(within(dialog).getByText('Définitions concernées : 1')).toBeInTheDocument()
})

test('the series is chosen, then started in the chosen order', async () => {
  const { user } = renderApp({
    ...base,
    path: '/chapters/chapter-1',
    definitions: [
      testDefinitionText({ id: 'c', term: 'Cathode', createdAt: 1 }),
      testDefinitionText({ id: 'a', term: 'anode', createdAt: 2 }),
    ],
  })
  await user.click(await screen.findByRole('button', { name: 'Exercice' }))
  const dialog = screen.getByRole('dialog', { name: 'Exercice' })
  // One at random has no order to choose; choosing does not start anything
  await user.click(within(dialog).getByRole('radio', { name: 'Une définition au hasard' }))
  expect(within(dialog).queryByRole('radiogroup', { name: 'Ordre' })).not.toBeInTheDocument()
  await user.click(within(dialog).getByRole('radio', { name: 'Toutes' }))
  await user.click(within(dialog).getByRole('radio', { name: 'Ordre alphabétique' }))
  expect(screen.getByRole('dialog', { name: 'Exercice' })).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: 'Lancer' }))

  expect(await screen.findByText('Définition 1 sur 2')).toBeInTheDocument()
  expect(new URLSearchParams(window.location.search).get('ids')).toBe('a,c')
})

test('the series cannot start when nothing matches', async () => {
  const { user } = renderApp({ ...base, path: '/chapters/chapter-1' })
  await user.click(await screen.findByRole('button', { name: 'Exercice' }))
  const dialog = screen.getByRole('dialog', { name: 'Exercice' })
  fireEvent.change(within(dialog).getByRole('slider', { name: 'Du niveau' }), {
    target: { value: '7' },
  })
  expect(within(dialog).getByText('Définitions concernées : 0')).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Lancer' })).toBeDisabled()
})

test('a learned definition is trained on the blank page', async () => {
  renderApp({
    ...base,
    path: '/definitions/definition-1',
    progress: [testProgress({ level: 'LEVEL_4' })],
  })
  expect(await screen.findByRole('button', { name: 'S’entraîner' })).toBeInTheDocument()
})
