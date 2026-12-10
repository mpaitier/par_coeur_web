import { fireEvent, screen, within } from '@testing-library/react'
import { testChapter, testCourse, testDeadline, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 9, 12))
})
afterEach(() => vi.useRealTimers())

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse({ numberedChapters: true })],
  chapters: [testChapter(), testChapter({ id: 'chapter-2', title: 'Transistors', createdAt: 2 })],
}

test('a click on the strip of the next deadline opens the deadlines of the course', async () => {
  const { user } = renderApp({
    ...base,
    path: '/courses/course-1',
    deadlines: [testDeadline({ title: 'Partiel', date: '2027-01-12' })],
  })
  await user.click(await screen.findByRole('link', { name: /Prochaine échéance : Partiel/ }))
  expect(
    await screen.findByRole('heading', { name: 'Échéances · Électronique' }),
  ).toBeInTheDocument()
})

test('the course opens its deadlines, past ones included, from the earliest', async () => {
  const { user } = renderApp({
    ...base,
    path: '/courses/course-1',
    deadlines: [
      testDeadline({
        title: 'Partiel',
        date: '2027-01-12',
        chapterIds: ['chapter-2', 'chapter-1'],
      }),
      testDeadline({ id: 'd2', title: 'TP noté', date: '2026-11-02', reminderDays: [] }),
    ],
  })
  await user.click(await screen.findByRole('button', { name: 'Échéances' }))
  expect(screen.getByRole('heading', { name: 'Échéances · Électronique' })).toBeInTheDocument()
  const cards = screen.getAllByRole('article')
  expect(cards.map((it) => it.getAttribute('aria-label'))).toEqual(['TP noté', 'Partiel'])
  expect(within(cards[0]!).getByText('Passée')).toBeInTheDocument()
  const exam = cards[1]!
  expect(within(exam).getByText('mardi 12 janvier 2027')).toBeInTheDocument()
  expect(within(exam).getByText('1. Diodes, 2. Transistors')).toBeInTheDocument()
  expect(within(exam).getByText('Rappels : J-7')).toBeInTheDocument()
  expect(within(exam).getByText('J-34')).toBeInTheDocument()
})

test('a new deadline is a week ahead, with its chapters and reminders', async () => {
  const { user, deadlineRepository } = renderApp({ ...base, path: '/courses/course-1/deadlines' })
  expect(await screen.findByText('Aucune échéance pour ce cours.')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Nouvelle échéance' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle échéance' })
  expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-16')
  expect(within(dialog).getByRole('button', { name: 'Créer' })).toBeDisabled()

  await user.type(within(dialog).getByLabelText('Intitulé (partiel, oral…)'), 'Oral')
  fireEvent.change(within(dialog).getByLabelText('Date'), { target: { value: '2027-01-20' } })
  expect(within(dialog).getByText('mercredi 20 janvier 2027')).toBeInTheDocument()
  await user.click(within(dialog).getByRole('checkbox', { name: '2. Transistors' }))
  expect(within(dialog).getByText('1 / 2')).toBeInTheDocument()
  await user.type(within(dialog).getByLabelText('Jours avant'), '1a2')
  expect(within(dialog).getByLabelText('Jours avant')).toHaveValue('12')
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter le rappel' }))
  await user.type(within(dialog).getByLabelText('Jours avant'), '3{Enter}')
  expect(
    within(within(dialog).getByRole('list', { name: 'Rappels' }))
      .getAllByRole('listitem')
      .map((it) => it.textContent),
  ).toEqual(['J-12✕', 'J-7✕', 'J-3✕'])
  await user.click(within(dialog).getByRole('button', { name: 'Retirer le rappel J-7' }))
  await user.click(within(dialog).getByRole('button', { name: 'Créer' }))

  expect(await screen.findByRole('article', { name: 'Oral' })).toBeInTheDocument()
  expect(await deadlineRepository.getDeadlines(TEST_USER_ID)).toEqual([
    expect.objectContaining({
      title: 'Oral',
      date: '2027-01-20',
      chapterIds: ['chapter-2'],
      reminderDays: [12, 3],
    }),
  ])
})

test('a deadline is edited, then deleted after confirmation', async () => {
  const { user, deadlineRepository } = renderApp({
    ...base,
    path: '/courses/course-1/deadlines',
    deadlines: [testDeadline({ chapterIds: ['chapter-1'] })],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Partiel' }))
  await user.click(screen.getByRole('menuitem', { name: 'Modifier' }))
  const dialog = screen.getByRole('dialog', { name: 'Modifier l’échéance' })
  expect(within(dialog).getByRole('checkbox', { name: '1. Diodes' })).toBeChecked()
  const title = within(dialog).getByLabelText('Intitulé (partiel, oral…)')
  await user.clear(title)
  await user.type(title, 'Partiel final')
  await user.click(within(dialog).getByRole('checkbox', { name: '1. Diodes' }))
  await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
  expect(await screen.findByRole('article', { name: 'Partiel final' })).toBeInTheDocument()
  expect((await deadlineRepository.getDeadlines(TEST_USER_ID))[0]?.chapterIds).toEqual([])

  await user.click(screen.getByRole('button', { name: 'Plus d’actions pour Partiel final' }))
  await user.click(screen.getByRole('menuitem', { name: 'Supprimer' }))
  expect(screen.getByText('L’échéance « Partiel final » sera supprimée.')).toBeInTheDocument()
  await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Aucune échéance pour ce cours.')).toBeInTheDocument()
})
