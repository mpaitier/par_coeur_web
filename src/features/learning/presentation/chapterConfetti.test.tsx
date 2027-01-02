import { act, fireEvent, screen } from '@testing-library/react'
import {
  testChapter,
  testCourse,
  testDefinitionText,
  testFlashcardProgress,
  testFlashcardText,
  testProgress,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp } from '../../../test/renderApp'

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter()],
  definitions: [testDefinitionText({ content: 'Composant.' })],
  flashcards: [testFlashcardText({ answer: 'Le volt' })],
}
const learnedDefinition = testProgress({ level: 'LEVEL_4' })
const reviewed = (result: 'RIGHT' | 'WRONG') =>
  testFlashcardProgress({ reviews: [{ result, reviewedAt: 1 }] })

const nothing = () => undefined

beforeEach(() => {
  vi.useFakeTimers()
  // jsdom does not draw: everything the explosion calls does nothing
  const context = {
    setTransform: nothing,
    translate: nothing,
    rotate: nothing,
    fillRect: nothing,
  }
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    context as unknown as RenderingContext as never,
  )
})
afterEach(() => {
  vi.useRealTimers()
  vi.restoreAllMocks()
})

const wait = (millis: number) => act(() => vi.advanceTimersByTimeAsync(millis))

async function answer(text: string, verdict: string) {
  await wait(0)
  fireEvent.change(screen.getByLabelText('Ma réponse'), { target: { value: text } })
  fireEvent.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  fireEvent.click(screen.getByRole('button', { name: verdict }))
  await wait(0)
}

test('the flashcard that completes a chapter throws confetti, still there over the recap', async () => {
  renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1',
    progress: [learnedDefinition],
    flashcardProgress: [reviewed('WRONG')],
  })
  await answer('Le volt', 'Oui')
  const confetti = screen.getByTestId('confetti')
  await wait(1_000)
  expect(screen.getByRole('heading', { name: 'Récapitulatif' })).toBeInTheDocument()
  expect(screen.getByTestId('confetti')).toBe(confetti)
  await wait(4_000)
  expect(screen.queryByTestId('confetti')).not.toBeInTheDocument()
})

test('no confetti while something is left to learn', async () => {
  renderApp({ ...base, path: '/flashcard-training?ids=flashcard-1' })
  await answer('Le volt', 'Oui')
  expect(screen.queryByTestId('confetti')).not.toBeInTheDocument()
})

test('training a learned chapter again throws nothing', async () => {
  renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1',
    progress: [learnedDefinition],
    flashcardProgress: [reviewed('RIGHT')],
  })
  await answer('Le volt', 'Oui')
  expect(screen.queryByTestId('confetti')).not.toBeInTheDocument()
})

test('a definition that reaches its last level can complete the chapter too', async () => {
  renderApp({
    ...base,
    path: '/exercise?ids=definition-1&i=0',
    progress: [testProgress({ level: 'LEVEL_3_MANY_BLANKS' })],
    flashcardProgress: [reviewed('RIGHT')],
  })
  await wait(0)
  fireEvent.change(screen.getByLabelText('Ta définition'), { target: { value: 'Composant.' } })
  fireEvent.click(screen.getByRole('button', { name: 'Vérifier' }))
  await wait(0)
  expect(screen.getByTestId('confetti')).toBeInTheDocument()
})
