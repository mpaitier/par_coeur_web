import { act, fireEvent, screen, within } from '@testing-library/react'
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
  courses: [testCourse()],
  chapters: [testChapter()],
  definitions: [testDefinitionText()],
  progress: [testProgress({ level: 'LEVEL_4' })],
}

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

const wait = (millis: number) => act(() => vi.advanceTimersByTimeAsync(millis))

const resetButton = () =>
  within(screen.getByRole('dialog')).getByRole('button', { name: 'Réinitialiser' })

const startedCount = async (stores: ReturnType<typeof renderApp>['stores']) =>
  (await stores.progress.getAll(TEST_USER_ID)).length

test('a definition is reset once the button was held for two seconds', async () => {
  const { stores } = renderApp({ ...base, path: '/definitions/definition-1' })
  await wait(0)
  fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser l’apprentissage' }))

  // Released too early, then left with the mouse: nothing happens
  fireEvent.pointerDown(resetButton(), { button: 0 })
  await wait(1_900)
  fireEvent.pointerUp(resetButton())
  fireEvent.click(resetButton())
  fireEvent.pointerDown(resetButton(), { button: 0 })
  fireEvent.pointerLeave(resetButton())
  await wait(3_000)
  expect(await startedCount(stores)).toBe(1)

  fireEvent.pointerDown(resetButton(), { button: 0 })
  await wait(2_000)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await startedCount(stores)).toBe(0)
  expect(screen.getByText('Pas commencée')).toBeInTheDocument()
  // Nothing left to reset
  expect(
    screen.queryByRole('button', { name: 'Réinitialiser l’apprentissage' }),
  ).not.toBeInTheDocument()
})

test('with the keyboard, the reset runs when the key held is released', async () => {
  const { stores } = renderApp({ ...base, path: '/definitions/definition-1' })
  await wait(0)
  fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser l’apprentissage' }))
  fireEvent.keyDown(resetButton(), { key: 'Enter' })
  await wait(1_000)
  fireEvent.keyDown(resetButton(), { key: 'Enter', repeat: true })
  await wait(1_000)
  expect(await startedCount(stores)).toBe(1)
  fireEvent.keyUp(resetButton(), { key: 'Enter' })
  await wait(0)
  expect(await startedCount(stores)).toBe(0)
})

test('a chapter asks twice, with the buttons swapped the second time', async () => {
  const { stores } = renderApp({
    ...base,
    path: '/chapters/chapter-1',
    definitions: [testDefinitionText(), testDefinitionText({ id: 'definition-2', term: 'Zener' })],
    progress: [testProgress(), testProgress({ definitionId: 'definition-2' })],
  })
  await wait(0)
  const names = () =>
    within(screen.getByRole('dialog'))
      .getAllByRole('button')
      .map((it) => it.textContent)
  const hold = async () => {
    fireEvent.click(screen.getByRole('button', { name: 'Réinitialiser le chapitre' }))
    expect(names()).toEqual(['Annuler', 'Réinitialiser'])
    fireEvent.pointerDown(resetButton(), { button: 0 })
    await wait(2_000)
    expect(names()).toEqual(['Réinitialiser', 'Annuler'])
  }

  await hold()
  expect(await startedCount(stores)).toBe(2)
  const cancel = screen.getByRole('button', { name: 'Annuler' })
  expect(cancel).toHaveFocus()
  fireEvent.click(cancel)
  await wait(0)
  expect(await startedCount(stores)).toBe(2)

  await hold()
  fireEvent.click(resetButton())
  await wait(0)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(await startedCount(stores)).toBe(0)
})
