import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import {
  testChapter,
  testCourse,
  testFlashcardProgress,
  testFlashcardText,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

beforeEach(() => vi.spyOn(Math, 'random').mockReturnValue(0.999999))

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter()],
}

const reviewsOf = async (stores: ReturnType<typeof renderApp>['stores'], id = 'flashcard-1') =>
  (await stores.flashcardProgress.getAll(TEST_USER_ID)).find((it) => it.flashcardId === id)
    ?.reviews ?? []

test('the flashcards tab shows the cards with their history, and adds new ones', async () => {
  const { user, flashcardRepository } = renderApp({
    ...base,
    path: '/chapters/chapter-1',
    flashcards: [testFlashcardText()],
    flashcardProgress: [
      testFlashcardProgress({
        reviews: [
          { result: 'WRONG', reviewedAt: 1 },
          { result: 'RIGHT', reviewedAt: 2 },
        ],
      }),
    ],
  })
  await user.click(await screen.findByRole('tab', { name: 'Flashcards' }))
  expect(window.location.search).toBe('?tab=flashcards')
  const card = screen.getByRole('article', { name: 'Unité de la tension ?' })
  expect(
    within(card).getByRole('img', { name: 'Derniers résultats : Faux, Vrai' }),
  ).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Nouvelle flashcard' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle flashcard' })
  await user.type(within(dialog).getByLabelText('Question'), 'Unité du courant ?')
  await user.type(within(dialog).getByLabelText('Réponse'), 'L’ampère')
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  expect(await within(dialog).findByRole('status')).toHaveTextContent(
    '« Unité du courant ? » ajoutée',
  )
  await user.click(within(dialog).getByRole('button', { name: 'Terminer' }))
  expect(screen.getAllByRole('article').map((it) => it.getAttribute('aria-label'))).toEqual([
    'Unité de la tension ?',
    'Unité du courant ?',
  ])
  expect(await flashcardRepository.getFlashcards(TEST_USER_ID)).toHaveLength(2)
})

test('the flashcards are sorted from the menu, the same order picked again flips', async () => {
  const { user } = renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
    flashcards: [
      testFlashcardText({ id: 'old', question: 'Ancienne ?' }),
      testFlashcardText({ id: 'recent', question: 'Récente ?', createdAt: 300 }),
      testFlashcardText({ id: 'middle', question: 'Moyenne ?', createdAt: 200 }),
    ],
    flashcardProgress: [
      testFlashcardProgress({
        flashcardId: 'recent',
        reviews: [{ result: 'WRONG', reviewedAt: 1 }],
      }),
      testFlashcardProgress({
        flashcardId: 'middle',
        reviews: [{ result: 'RIGHT', reviewedAt: 1 }],
      }),
    ],
  })
  const order = () => screen.getAllByRole('article').map((it) => it.getAttribute('aria-label'))
  await screen.findByRole('article', { name: 'Ancienne ?' })
  expect(order()).toEqual(['Ancienne ?', 'Moyenne ?', 'Récente ?'])

  await user.click(screen.getByRole('button', { name: 'Trier les flashcards' }))
  expect(screen.getByRole('menuitemradio', { name: 'Ordre alphabétique, de A à Z' })).toBeChecked()
  await user.click(screen.getByRole('menuitemradio', { name: 'Récemment ajoutées' }))
  expect(order()).toEqual(['Récente ?', 'Moyenne ?', 'Ancienne ?'])

  await user.click(screen.getByRole('button', { name: 'Trier les flashcards' }))
  await user.click(
    screen.getByRole('menuitemradio', { name: 'Récemment ajoutées, les plus récentes d’abord' }),
  )
  expect(order()).toEqual(['Ancienne ?', 'Moyenne ?', 'Récente ?'])
  // Still open, with the arrow turned
  expect(
    screen.getByRole('menuitemradio', { name: 'Récemment ajoutées, les plus anciennes d’abord' }),
  ).toBeChecked()

  await user.click(screen.getByRole('menuitemradio', { name: 'Dernier résultat' }))
  expect(order()).toEqual(['Récente ?', 'Moyenne ?', 'Ancienne ?'])
  expect(JSON.parse(localStorage.getItem('flashcard_sort') ?? '')).toEqual({
    order: 'LAST_RESULT',
    ascending: true,
  })
})

test('the sort chosen is kept for the next chapter opened', async () => {
  localStorage.setItem('flashcard_sort', JSON.stringify({ order: 'QUESTION', ascending: false }))
  renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
    flashcards: [
      testFlashcardText({ id: 'a', question: 'Ampère ?' }),
      testFlashcardText({ id: 'v', question: 'Volt ?' }),
    ],
  })
  await screen.findByRole('article', { name: 'Volt ?' })
  expect(screen.getAllByRole('article').map((it) => it.getAttribute('aria-label'))).toEqual([
    'Volt ?',
    'Ampère ?',
  ])
  expect(screen.queryByRole('button', { name: 'Trier les flashcards' })).toBeInTheDocument()
})

test('a flashcard opens in full size, turns over, and goes back to the tab once deleted', async () => {
  const { user, flashcardRepository } = renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
    flashcards: [testFlashcardText()],
  })
  await user.click(await screen.findByRole('link', { name: 'Unité de la tension ?' }))
  const card = await screen.findByRole('button', {
    name: 'Cliquer sur la carte pour afficher la réponse',
  })
  await user.click(card)
  expect(
    screen.getByRole('button', { name: 'Cliquer sur la carte pour la masquer' }),
  ).toBeInTheDocument()
  expect(screen.getByRole('img', { name: 'Jamais révisée' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Modifier' }))
  const answer = within(screen.getByRole('dialog')).getByLabelText('Réponse')
  await user.clear(answer)
  await user.type(answer, 'Le volt (V)')
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByText('Le volt (V)')).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Supprimer' }))
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Aucune flashcard dans ce chapitre.')).toBeInTheDocument()
  expect(await flashcardRepository.getFlashcards(TEST_USER_ID)).toEqual([])
})

test('the flip button of a card in the grid turns it to the answer, and back', async () => {
  const { user } = renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
    flashcards: [testFlashcardText()],
  })
  const card = await screen.findByRole('article', { name: 'Unité de la tension ?' })
  await user.click(within(card).getByRole('button', { name: 'Retourner la carte' }))
  expect(within(card).getByRole('link', { name: 'Le volt' })).toBeInTheDocument()
  expect(within(card).queryByRole('link', { name: 'Unité de la tension ?' })).toBeNull()

  await user.click(within(card).getByRole('button', { name: 'Revenir à la question' }))
  expect(within(card).getByRole('link', { name: 'Unité de la tension ?' })).toBeInTheDocument()
})

test('a flashcard page turns with its button, and starts an exercise on that card', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcards/flashcard-1',
    flashcards: [testFlashcardText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Retourner la carte' }))
  expect(
    screen.getByRole('button', { name: 'Cliquer sur la carte pour la masquer' }),
  ).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'S’exercer' }))
  expect(await screen.findByLabelText('Ma réponse')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/flashcard-training')
  expect(window.location.search).toContain('ids=flashcard-1')
})

test('an exact answer only gets "Oui" and is recorded right', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1&i=0',
    flashcards: [testFlashcardText()],
  })
  await user.type(await screen.findByLabelText('Ma réponse'), ' Le volt ')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  const verdict = screen.getByRole('region', { name: 'Ton verdict' })
  expect(
    within(verdict)
      .getAllByRole('button')
      .map((it) => it.textContent),
  ).toEqual(['Oui'])
  await user.click(within(verdict).getByRole('button', { name: 'Oui' }))
  expect(await screen.findByText('Vrai : 1 sur 1')).toBeInTheDocument()
  expect((await reviewsOf(stores)).map((it) => it.result)).toEqual(['RIGHT'])
})

test('an empty answer only gets "Non", a different one is judged by the user', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/flashcard-training?ids=a,b&i=0',
    flashcards: [
      testFlashcardText({ id: 'a', question: 'Q1', answer: 'Le volt' }),
      testFlashcardText({ id: 'b', question: 'Q2', answer: 'L’ampère' }),
    ],
  })
  expect(await screen.findByText('Carte 1 sur 2')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  let verdict = screen.getByRole('region', { name: 'Ton verdict' })
  expect(
    within(verdict)
      .getAllByRole('button')
      .map((it) => it.textContent),
  ).toEqual(['Non'])
  await user.click(within(verdict).getByRole('button', { name: 'Non' }))

  expect(await screen.findByText('Carte 2 sur 2')).toBeInTheDocument()
  expect(screen.getByLabelText('Ma réponse')).toHaveValue('')
  await user.type(screen.getByLabelText('Ma réponse'), 'l’ampere')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  verdict = screen.getByRole('region', { name: 'Ton verdict' })
  expect(within(verdict).getByText(/Pas tout à fait la réponse attendue/)).toBeInTheDocument()
  expect(
    within(verdict)
      .getAllByRole('button')
      .map((it) => it.textContent),
  ).toEqual(['Non', 'Un peu', 'Oui'])
  await user.click(within(verdict).getByRole('button', { name: 'Un peu' }))

  expect(await screen.findByText('Vrai : 0 sur 2')).toBeInTheDocument()
  expect((await reviewsOf(stores, 'a')).map((it) => it.result)).toEqual(['WRONG'])
  expect((await reviewsOf(stores, 'b')).map((it) => it.result)).toEqual(['ALMOST'])
})

// Drags the card with the pointer by (x, y), then releases it
function swipe(card: HTMLElement, x: number, y: number) {
  fireEvent.pointerDown(card, { pointerId: 1, button: 0, clientX: 200, clientY: 200 })
  fireEvent.pointerMove(card, { pointerId: 1, clientX: 200 + x / 2, clientY: 200 + y / 2 })
  fireEvent.pointerMove(card, { pointerId: 1, clientX: 200 + x, clientY: 200 + y })
  fireEvent.pointerUp(card, { pointerId: 1, clientX: 200 + x, clientY: 200 + y })
}

test('the turned card is judged by swiping it', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/flashcard-training?ids=a,b&i=0',
    flashcards: [
      testFlashcardText({ id: 'a', question: 'Q1', answer: 'Le volt' }),
      testFlashcardText({ id: 'b', question: 'Q2', answer: 'L’ampère' }),
    ],
  })
  // Exact answer: only "Oui", so only a swipe to the right counts
  await user.type(await screen.findByLabelText('Ma réponse'), 'Le volt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  swipe(screen.getByRole('group', { name: 'Carte' }), -300, 0)
  expect(screen.getByRole('button', { name: 'Oui' })).toBeEnabled()
  // Too short: the card comes back
  swipe(screen.getByRole('group', { name: 'Carte' }), 40, 0)
  expect(screen.getByRole('button', { name: 'Oui' })).toBeEnabled()
  swipe(screen.getByRole('group', { name: 'Carte' }), 300, 0)
  expect(screen.getByRole('button', { name: 'Oui' })).toBeDisabled()

  expect(await screen.findByText('Carte 2 sur 2')).toBeInTheDocument()
  await user.type(screen.getByLabelText('Ma réponse'), 'l’ampere')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  expect(screen.getByText(/glisser la carte/)).toBeInTheDocument()
  swipe(screen.getByRole('group', { name: 'Carte' }), 20, 200)

  expect(await screen.findByText('Vrai : 1 sur 2')).toBeInTheDocument()
  expect((await reviewsOf(stores, 'a')).map((it) => it.result)).toEqual(['RIGHT'])
  expect((await reviewsOf(stores, 'b')).map((it) => it.result)).toEqual(['ALMOST'])
})

test('the missed cards can be done again', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1&i=0',
    flashcards: [testFlashcardText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Non' }))
  await user.click(await screen.findByRole('button', { name: 'Refaire les ratées (1)' }))
  expect(await screen.findByLabelText('Ma réponse')).toHaveValue('')
  await user.type(screen.getByLabelText('Ma réponse'), 'Le volt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Oui' }))
  expect(await screen.findByText('Vrai : 1 sur 1')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /Refaire les ratées/ })).not.toBeInTheDocument()
  expect((await reviewsOf(stores)).map((it) => it.result)).toEqual(['WRONG', 'RIGHT'])
})

test('fixing the answer during the correction can make it exact', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1&i=0',
    flashcards: [testFlashcardText()],
  })
  await user.type(await screen.findByLabelText('Ma réponse'), 'Le Volt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  expect(screen.getAllByRole('button', { name: /Non|Un peu|Oui/ })).toHaveLength(3)
  await user.click(screen.getByRole('button', { name: 'Modifier' }))
  const answer = within(screen.getByRole('dialog')).getByLabelText('Réponse')
  await user.clear(answer)
  await user.type(answer, 'Le Volt')
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Enregistrer' }))
  const verdict = await screen.findByRole('region', { name: 'Ton verdict' })
  expect(await within(verdict).findByRole('button', { name: 'Oui' })).toBeInTheDocument()
  expect(within(verdict).queryByRole('button', { name: 'Non' })).not.toBeInTheDocument()
})

test('the exercise dialog draws flashcards by last result', async () => {
  const { user } = renderApp({
    ...base,
    path: '/courses/course-1',
    flashcards: [testFlashcardText(), testFlashcardText({ id: 'f2', question: 'Q2' })],
    flashcardProgress: [testFlashcardProgress()],
  })
  await user.click(await screen.findByRole('button', { name: 'Exercice' }))
  const dialog = screen.getByRole('dialog', { name: 'Exercice' })
  await user.click(within(dialog).getByRole('tab', { name: 'Flashcards' }))
  expect(within(dialog).getByText('Flashcards concernées : 2')).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: 'Vrai' }))
  expect(within(dialog).getByText('Flashcards concernées : 1')).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: 'Lancer' }))
  expect(await screen.findByText('Q2')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/flashcard-training')
})

test('the flashcards can be trained in creation order', async () => {
  const { user } = renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
    flashcards: [
      testFlashcardText({ id: 'late', question: 'Après', createdAt: 20 }),
      testFlashcardText({ id: 'early', question: 'Avant', createdAt: 10 }),
    ],
  })
  await user.click(await screen.findByRole('button', { name: 'Exercice' }))
  const dialog = screen.getByRole('dialog', { name: 'Exercice' })
  await user.click(within(dialog).getByRole('tab', { name: 'Flashcards' }))
  await user.click(within(dialog).getByRole('radio', { name: 'Ordre de création' }))
  await user.click(within(dialog).getByRole('button', { name: 'Lancer' }))

  expect(await screen.findByText('Avant')).toBeInTheDocument()
  expect(new URLSearchParams(window.location.search).get('ids')).toBe('early,late')
})

test('chapter and course cards count the learned flashcards', async () => {
  renderApp({
    ...base,
    path: '/courses/course-1',
    flashcards: [testFlashcardText(), testFlashcardText({ id: 'f2' })],
    flashcardProgress: [
      testFlashcardProgress({
        reviews: [{ result: 'RIGHT', reviewedAt: Date.UTC(2026, 11, 8, 12) }],
      }),
    ],
  })
  const card = await screen.findByRole('article', { name: 'Diodes' })
  expect(within(card).getByText('Flashcards apprises : 1 / 2')).toBeInTheDocument()
  expect(within(card).getByText('Dernière révision : 8 déc. 2026')).toBeInTheDocument()
})

test('a new flashcard is written in Simple, Avancé adds the hint and the template and stays', async () => {
  const { user, flashcardRepository } = renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
  })
  await user.click(await screen.findByRole('button', { name: 'Nouvelle flashcard' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle flashcard' })
  expect(within(dialog).getByRole('radio', { name: 'Simple' })).toBeChecked()
  expect(within(dialog).queryByLabelText('Indice (facultatif)')).not.toBeInTheDocument()
  expect(within(dialog).queryByRole('tab', { name: 'Aperçu' })).not.toBeInTheDocument()

  await user.click(within(dialog).getByRole('radio', { name: 'Avancé' }))
  await user.type(within(dialog).getByLabelText('Question'), 'Élévateur de la scapula ?')
  await user.type(within(dialog).getByLabelText('Réponse'), 'C1-C4')
  await user.type(within(dialog).getByLabelText('Indice (facultatif)'), 'Muscle du cou')
  await user.type(within(dialog).getByLabelText('Modèle de réponse (facultatif)'), 'Origine :')
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  expect(await within(dialog).findByRole('status')).toHaveTextContent('ajoutée')
  // The mode stays for the next flashcard, its fields empty again
  expect(within(dialog).getByRole('radio', { name: 'Avancé' })).toBeChecked()
  expect(within(dialog).getByLabelText('Indice (facultatif)')).toHaveValue('')
  expect((await flashcardRepository.getFlashcards(TEST_USER_ID))[0]).toMatchObject({
    hint: 'Muscle du cou',
    answerTemplate: 'Origine :',
  })

  // Closed and opened again: back to Simple
  await user.click(within(dialog).getByRole('button', { name: 'Terminer' }))
  await user.click(screen.getByRole('button', { name: 'Nouvelle flashcard' }))
  expect(
    within(screen.getByRole('dialog', { name: 'Nouvelle flashcard' })).getByRole('radio', {
      name: 'Simple',
    }),
  ).toBeChecked()
})

test('the answer template can be kept for the next flashcard', async () => {
  const { user, flashcardRepository } = renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
  })
  await user.click(await screen.findByRole('button', { name: 'Nouvelle flashcard' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle flashcard' })
  await user.click(within(dialog).getByRole('radio', { name: 'Avancé' }))
  const keep = within(dialog).getByRole('switch', {
    name: 'Garder ce modèle pour la flashcard suivante',
  })
  expect(keep).not.toBeChecked()
  await user.click(keep)

  await user.type(within(dialog).getByLabelText('Question'), 'Grand dentelé ?')
  await user.type(within(dialog).getByLabelText('Réponse'), 'Côtes 1 à 10')
  await user.type(within(dialog).getByLabelText('Modèle de réponse (facultatif)'), 'Origine :')
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  expect(await within(dialog).findByRole('status')).toHaveTextContent('ajoutée')
  // Question and answer empty again, the template kept, the switch still on
  expect(within(dialog).getByLabelText('Question')).toHaveValue('')
  expect(within(dialog).getByLabelText('Modèle de réponse (facultatif)')).toHaveValue('Origine :')
  expect(keep).toBeChecked()

  // Switched off: the next flashcard starts without template
  await user.click(keep)
  await user.type(within(dialog).getByLabelText('Question'), 'Petit pectoral ?')
  await user.type(within(dialog).getByLabelText('Réponse'), 'Côtes 3 à 5')
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  await waitFor(() =>
    expect(within(dialog).getByLabelText('Modèle de réponse (facultatif)')).toHaveValue(''),
  )
  const saved = await flashcardRepository.getFlashcards(TEST_USER_ID)
  expect(saved.map((it) => it.answerTemplate)).toEqual(['Origine :', 'Origine :'])
})

test('the edition has no switch to keep the template', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcards/flashcard-1',
    flashcards: [testFlashcardText({ answerTemplate: 'Origine :' })],
  })
  await user.click(await screen.findByRole('button', { name: 'Modifier' }))
  const dialog = screen.getByRole('dialog', { name: 'Modifier la flashcard' })
  expect(within(dialog).queryByRole('switch')).not.toBeInTheDocument()
})

test('a flashcard with a hint opens in Avancé, Simple keeps the hint', async () => {
  const { user, flashcardRepository } = renderApp({
    ...base,
    path: '/flashcards/flashcard-1',
    flashcards: [testFlashcardText({ hint: 'Commence par V' })],
  })
  await user.click(await screen.findByRole('button', { name: 'Modifier' }))
  const dialog = screen.getByRole('dialog', { name: 'Modifier la flashcard' })
  expect(within(dialog).getByRole('radio', { name: 'Avancé' })).toBeChecked()
  expect(within(dialog).getByLabelText('Indice (facultatif)')).toHaveValue('Commence par V')

  await user.click(within(dialog).getByRole('radio', { name: 'Simple' }))
  expect(within(dialog).getByText(/restent enregistrés/)).toBeInTheDocument()
  await user.clear(within(dialog).getByLabelText('Réponse'))
  await user.type(within(dialog).getByLabelText('Réponse'), 'Volt')
  await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
  expect((await flashcardRepository.getFlashcards(TEST_USER_ID))[0]).toMatchObject({
    answer: 'Volt',
    hint: 'Commence par V',
  })
})

test('the hint shows on demand, a right answer found with it is recorded blue', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1&i=0',
    flashcards: [testFlashcardText({ hint: 'Commence par **V**' })],
  })
  expect(screen.queryByRole('complementary', { name: 'Indice' })).not.toBeInTheDocument()
  await user.click(await screen.findByRole('button', { name: 'Afficher l’indice' }))
  expect(screen.getByRole('complementary', { name: 'Indice' })).toHaveTextContent('Commence par V')
  expect(screen.queryByRole('button', { name: 'Afficher l’indice' })).not.toBeInTheDocument()

  await user.type(screen.getByLabelText('Ma réponse'), 'Le volt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  const verdict = screen.getByRole('region', { name: 'Ton verdict' })
  await user.click(within(verdict).getByRole('button', { name: 'Oui, avec l’indice' }))
  expect(await screen.findByText(/avec l’indice : 1/)).toBeInTheDocument()
  expect((await reviewsOf(stores)).map((it) => it.result)).toEqual(['HINT'])
})

test('no hint button on a card without a hint', async () => {
  renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1&i=0',
    flashcards: [testFlashcardText()],
  })
  expect(await screen.findByLabelText('Ma réponse')).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Afficher l’indice' })).not.toBeInTheDocument()
  expect(screen.queryByRole('switch')).not.toBeInTheDocument()
})

test('the answer template goes after what is written, and cannot be taken back', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1&i=0',
    flashcards: [testFlashcardText({ answerTemplate: '- Origine :\n- Trajet :' })],
  })
  const field = await screen.findByLabelText('Ma réponse')
  await user.type(field, 'Muscle du cou{Enter}')
  const toggle = screen.getByRole('switch', { name: 'Ajouter le modèle de réponse' })
  await user.click(toggle)
  expect(field).toHaveValue('Muscle du cou\n- Origine :\n- Trajet :')
  expect(toggle).toBeChecked()
  expect(toggle).toBeDisabled()
})

test('arrows open the flashcards before and after, in the order of the chapter', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcards/v',
    flashcards: [
      testFlashcardText({ id: 'v', question: 'Volt ?' }),
      testFlashcardText({ id: 'a', question: 'Ampère ?' }),
    ],
  })
  const arrows = await screen.findByRole('navigation', { name: 'Autres flashcards du chapitre' })
  expect(arrows).toHaveTextContent('2 / 2')
  expect(within(arrows).getByRole('button', { name: 'Flashcard suivante' })).toBeDisabled()
  await user.click(within(arrows).getByRole('button', { name: 'Flashcard précédente' }))
  expect(window.location.pathname).toBe('/flashcards/a')
  expect(await screen.findByText('1 / 2')).toBeInTheDocument()
})

test('a sideways swipe turns the card of the page', async () => {
  renderApp({ ...base, path: '/flashcards/flashcard-1', flashcards: [testFlashcardText()] })
  const card = await screen.findByRole('button', {
    name: 'Cliquer sur la carte pour afficher la réponse',
  })
  swipe(card, -150, 0)
  expect(
    screen.getByRole('button', { name: 'Cliquer sur la carte pour la masquer' }),
  ).toBeInTheDocument()
})

test('left alone on the question, the page says the card can be swiped', async () => {
  vi.useFakeTimers()
  try {
    renderApp({ ...base, path: '/flashcards/flashcard-1', flashcards: [testFlashcardText()] })
    await act(() => vi.advanceTimersByTimeAsync(0))
    expect(screen.queryByText('Glisser la carte pour la retourner')).not.toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(12_000))
    expect(screen.getByText('Glisser la carte pour la retourner')).toBeInTheDocument()
    fireEvent.pointerDown(screen.getByRole('main'))
    expect(screen.queryByText('Glisser la carte pour la retourner')).not.toBeInTheDocument()
  } finally {
    vi.useRealTimers()
  }
})

test('the answer field of the training grows with what is written', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1',
    flashcards: [testFlashcardText()],
  })
  const field = await screen.findByLabelText('Ma réponse')
  const height = () => parseFloat(field.style.height)
  const empty = height()
  expect(empty).toBeGreaterThan(0)
  // The first lines fit in the empty field
  await user.type(field, 'un{Enter}deux')
  expect(height()).toBe(empty)
  await user.type(field, '{Enter}trois{Enter}quatre{Enter}cinq{Enter}six{Enter}sept')
  expect(height()).toBeGreaterThan(empty)
  await user.clear(field)
  expect(height()).toBe(empty)
})

test('the question can be seen again during the correction, and the card judged from there', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1',
    flashcards: [testFlashcardText()],
  })
  await user.type(await screen.findByLabelText('Ma réponse'), 'Le watt')
  expect(screen.queryByRole('button', { name: 'Revoir la question' })).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  const question = screen.getByText('Unité de la tension ?').closest('[aria-hidden]')
  expect(question).toHaveAttribute('aria-hidden', 'true')

  await user.click(screen.getByRole('button', { name: 'Revoir la question' }))
  expect(question).toHaveAttribute('aria-hidden', 'false')
  expect(screen.getByLabelText('Ma réponse')).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Revoir la réponse' }))
  expect(question).toHaveAttribute('aria-hidden', 'true')

  // A click on the card does the same, a swipe too short does not
  const card = screen.getByRole('group', { name: 'Carte' })
  await user.click(card)
  expect(question).toHaveAttribute('aria-hidden', 'false')
  swipe(card, 40, 0)
  expect(question).toHaveAttribute('aria-hidden', 'false')

  await user.click(screen.getByRole('button', { name: 'Un peu' }))
  await waitFor(async () =>
    expect((await reviewsOf(stores)).map((it) => it.result)).toEqual(['ALMOST']),
  )
})

test('the turned card is judged with the arrow keys', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1,second,third,exact',
    flashcards: [
      testFlashcardText(),
      testFlashcardText({ id: 'second', question: 'Deuxième ?' }),
      testFlashcardText({ id: 'third', question: 'Troisième ?' }),
      testFlashcardText({ id: 'exact', question: 'Exacte ?', answer: 'Le volt' }),
    ],
  })
  const resultsOf = async (id: string) => (await reviewsOf(stores, id)).map((it) => it.result)

  // While the answer is written, the arrows move in the text
  await user.type(await screen.findByLabelText('Ma réponse'), 'Le watt{ArrowLeft}{ArrowRight}')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  expect(await resultsOf('flashcard-1')).toEqual([])

  // Not under the edit window
  await user.click(screen.getByRole('button', { name: 'Modifier' }))
  const dialog = screen.getByRole('dialog', { name: 'Modifier la flashcard' })
  within(dialog).getByRole('button', { name: 'Annuler' }).focus()
  await user.keyboard('{ArrowRight}')
  expect(await resultsOf('flashcard-1')).toEqual([])
  await user.click(within(dialog).getByRole('button', { name: 'Annuler' }))

  await user.keyboard('{ArrowLeft}')
  await screen.findByText('Deuxième ?')
  expect(await resultsOf('flashcard-1')).toEqual(['WRONG'])

  await user.type(screen.getByLabelText('Ma réponse'), 'Le watt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.keyboard('{ArrowDown}')
  await screen.findByText('Troisième ?')
  expect(await resultsOf('second')).toEqual(['ALMOST'])

  await user.type(screen.getByLabelText('Ma réponse'), 'Le watt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.keyboard('{ArrowRight}')
  await screen.findByText('Exacte ?')
  expect(await resultsOf('third')).toEqual(['RIGHT'])

  // Exact answer: only "Oui", so only the right arrow counts
  await user.type(screen.getByLabelText('Ma réponse'), 'Le volt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.keyboard('{ArrowLeft}{ArrowDown}')
  expect(await resultsOf('exact')).toEqual([])
  await user.keyboard('{ArrowRight}')
  expect(await screen.findByText(/Vrai : 2 sur 4/)).toBeInTheDocument()
  expect(await resultsOf('exact')).toEqual(['RIGHT'])
})

test('going back shows a judged card as it was left, and changes its verdict', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/flashcard-training?ids=a,b&i=0',
    flashcards: [
      testFlashcardText({ id: 'a', question: 'Q1', answer: 'Le volt' }),
      testFlashcardText({ id: 'b', question: 'Q2', answer: 'L’ampère' }),
    ],
    flashcardProgress: [
      testFlashcardProgress({ flashcardId: 'a', reviews: [{ result: 'WRONG', reviewedAt: 1 }] }),
    ],
  })
  const resultsOf = async (id: string) => (await reviewsOf(stores, id)).map((it) => it.result)
  await user.type(await screen.findByLabelText('Ma réponse'), 'Volt')
  expect(screen.getByRole('button', { name: 'Carte précédente' })).toBeDisabled()
  expect(screen.getByRole('button', { name: 'Carte suivante' })).toBeDisabled()
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Non' }))
  await screen.findByText('Carte 2 sur 2')
  await user.type(screen.getByLabelText('Ma réponse'), 'Brouillon')

  // The answer and the verdict are still there, and looking changes nothing
  await user.click(screen.getByRole('button', { name: 'Carte précédente' }))
  await screen.findByText('Carte 1 sur 2')
  expect(screen.getByLabelText('Ma réponse')).toHaveValue('Volt')
  expect(screen.getByText('Ton verdict : Faux. Tu peux le changer.')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Non' })).toHaveAttribute('aria-pressed', 'true')
  await user.click(screen.getByRole('button', { name: 'Carte suivante' }))
  await screen.findByText('Carte 2 sur 2')
  expect(screen.getByLabelText('Ma réponse')).toHaveValue('Brouillon')
  expect(await resultsOf('a')).toEqual(['WRONG', 'WRONG'])

  // Another verdict replaces the one of this round only
  await user.click(screen.getByRole('button', { name: 'Carte précédente' }))
  await user.click(await screen.findByRole('button', { name: 'Oui' }))
  await screen.findByText('Carte 2 sur 2')
  expect(await resultsOf('a')).toEqual(['WRONG', 'RIGHT'])

  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Un peu' }))
  expect(await screen.findByText('Vrai : 1 sur 2')).toBeInTheDocument()

  // The last card too, from the recap
  await user.click(screen.getByRole('button', { name: 'Revenir à la dernière carte' }))
  await user.click(await screen.findByRole('button', { name: 'Oui' }))
  expect(await screen.findByText('Vrai : 2 sur 2')).toBeInTheDocument()
  expect(await resultsOf('b')).toEqual(['RIGHT'])
})

// Result and done of each piece of the progress bar
const stepsOf = () =>
  [...screen.getByRole('progressbar', { name: 'Avancement de la série' }).children].map((it) => [
    it.getAttribute('data-result'),
    it.getAttribute('data-done') === 'true',
  ])

test('the bar gives each judged card its color, and the cards left are counted', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcard-training?ids=a,b,c&i=0',
    flashcards: ['a', 'b', 'c'].map((id) => testFlashcardText({ id, question: id })),
  })
  expect(await screen.findByText('Encore 3 cartes à faire')).toBeInTheDocument()
  expect(stepsOf()).toEqual([
    [null, false],
    [null, false],
    [null, false],
  ])
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Non' }))
  await screen.findByText('Carte 2 sur 3')
  await user.type(screen.getByLabelText('Ma réponse'), 'Volt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Un peu' }))
  await screen.findByText('Carte 3 sur 3')
  expect(screen.getByText('Encore 1 carte à faire')).toBeInTheDocument()
  expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '2')
  expect(stepsOf()).toEqual([
    ['WRONG', true],
    ['ALMOST', true],
    [null, false],
  ])
})

test('a reloaded round keeps the cards already done in the bar', async () => {
  renderApp({
    ...base,
    path: '/flashcard-training?ids=a,b&i=1',
    flashcards: ['a', 'b'].map((id) => testFlashcardText({ id, question: id })),
    flashcardProgress: [
      testFlashcardProgress({ flashcardId: 'a', reviews: [{ result: 'RIGHT', reviewedAt: 1 }] }),
    ],
  })
  expect(await screen.findByText('Encore 1 carte à faire')).toBeInTheDocument()
  expect(stepsOf()[0]).toEqual(['RIGHT', true])
})

test('each question shows its last result before it is answered', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcard-training?ids=a,b,c&i=0',
    flashcards: ['a', 'b', 'c'].map((id) => testFlashcardText({ id, question: id })),
    flashcardProgress: [
      testFlashcardProgress({
        flashcardId: 'a',
        reviews: [
          { result: 'RIGHT', reviewedAt: 1 },
          { result: 'ALMOST', reviewedAt: 2 },
        ],
      }),
      testFlashcardProgress({ flashcardId: 'b', reviews: [{ result: 'WRONG', reviewedAt: 1 }] }),
    ],
  })
  const previousOf = () =>
    [...screen.getByRole('progressbar').children].map((it) => it.getAttribute('data-previous'))
  expect(await screen.findByText('La dernière fois : presque')).toBeInTheDocument()
  expect(previousOf()).toEqual(['ALMOST', 'WRONG', null])
  expect(stepsOf().every(([result, done]) => result === null && done === false)).toBe(true)

  // Judged: the bar shows the new result, the card still says the one before
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Non' }))
  expect(await screen.findByText('La dernière fois : faux')).toBeInTheDocument()
  expect(previousOf()).toEqual(['ALMOST', 'WRONG', null])
  expect(stepsOf()[0]).toEqual(['WRONG', true])

  // Never reviewed: nothing to say
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Non' }))
  await screen.findByText('Carte 3 sur 3')
  expect(screen.queryByText(/La dernière fois/)).not.toBeInTheDocument()
})

test('the space bar turns the training card, except while writing', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1',
    flashcards: [testFlashcardText()],
  })
  const field = await screen.findByLabelText('Ma réponse')
  await user.type(field, 'Le watt')
  expect(field).toHaveValue('Le watt')
  expect(screen.queryByRole('region', { name: 'Ton verdict' })).not.toBeInTheDocument()

  field.blur()
  await user.keyboard(' ')
  expect(screen.getByRole('region', { name: 'Ton verdict' })).toBeInTheDocument()
  const question = screen.getByText('Unité de la tension ?').closest('[aria-hidden]')
  expect(question).toHaveAttribute('aria-hidden', 'true')
  await user.keyboard(' ')
  expect(question).toHaveAttribute('aria-hidden', 'false')

  // On a button, only the button is pressed
  screen.getByRole('button', { name: 'Revoir la réponse' }).focus()
  await user.keyboard(' ')
  expect(question).toHaveAttribute('aria-hidden', 'true')
})

test('the space bar turns the card of the flashcard page', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcards/flashcard-1',
    flashcards: [testFlashcardText()],
  })
  await screen.findByRole('button', { name: 'Cliquer sur la carte pour afficher la réponse' })
  await user.keyboard(' ')
  expect(
    screen.getByRole('button', { name: 'Cliquer sur la carte pour la masquer' }),
  ).toBeInTheDocument()
})
