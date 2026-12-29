import { screen, within } from '@testing-library/react'
import { testChapter, testCourse, testDeadline, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date(2026, 11, 9, 12))
})
afterEach(() => vi.useRealTimers())

// The calendar draws more than a thousand days: looking for a button by its
// name among all of them is slow in jsdom, so the search stays in one month
const dayButton = async (month: string, name: string) =>
  within(await screen.findByRole('region', { name: month })).findByRole('button', { name })

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse(), testCourse({ id: 'course-2', name: 'Anglais', color: -16_728_876 })],
  chapters: [
    testChapter(),
    testChapter({ id: 'chapter-2', courseId: 'course-2', title: 'Verbes' }),
  ],
}

test('the menu opens the calendar, where today is marked and the past is closed', async () => {
  const { user } = renderApp({ ...base, path: '/accueil' })
  await user.click(await screen.findByRole('button', { name: 'Ouvrir le menu' }))
  await user.click(screen.getByRole('link', { name: 'Calendrier' }))
  const today = await dayButton('Décembre 2026', 'mercredi 9 décembre 2026')
  expect(today).toHaveAttribute('aria-current', 'date')
  expect(await dayButton('Décembre 2026', 'mardi 8 décembre 2026')).toBeDisabled()
})

test('a day with deadlines lists them, and one opens in edition', async () => {
  const { user, deadlineRepository } = renderApp({
    ...base,
    path: '/calendar',
    deadlines: [
      testDeadline({ title: 'Partiel', date: '2027-01-12', chapterIds: ['chapter-1'] }),
      testDeadline({ id: 'd2', courseId: 'course-2', title: 'Oral', date: '2027-01-12' }),
    ],
  })
  await user.click(await dayButton('Janvier 2027', 'mardi 12 janvier 2027, 2 échéances'))
  const day = screen.getByRole('dialog', { name: 'Mardi 12 janvier 2027' })
  expect(within(day).getByText('• Diodes')).toBeInTheDocument()
  expect(within(day).getByText('Aucun chapitre associé')).toBeInTheDocument()
  expect(within(day).getAllByText('J-34')).toHaveLength(2)

  await user.click(within(day).getByRole('button', { name: 'Modifier Oral (Anglais)' }))
  const edit = screen.getByRole('dialog', { name: 'Modifier l’échéance' })
  await user.click(within(edit).getByRole('checkbox', { name: 'Verbes' }))
  await user.click(within(edit).getByRole('button', { name: 'Enregistrer' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(
    (await deadlineRepository.getDeadlines(TEST_USER_ID)).find((it) => it.id === 'd2')?.chapterIds,
  ).toEqual(['chapter-2'])
})

test('a free day to come creates a deadline once a course is chosen', async () => {
  const { user, deadlineRepository } = renderApp({ ...base, path: '/calendar' })
  await user.click(await dayButton('Décembre 2026', 'vendredi 18 décembre 2026'))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle échéance' })
  expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-18')
  expect(within(dialog).getByText('Ce cours n’a pas encore de chapitre.')).toBeInTheDocument()
  await user.type(within(dialog).getByLabelText('Intitulé (partiel, oral…)'), 'Partiel')
  const create = within(dialog).getByRole('button', { name: 'Créer' })
  expect(create).toBeDisabled()
  const chips = within(within(dialog).getByRole('group', { name: 'Cours' })).getAllByRole('button')
  expect(chips.map((it) => it.textContent)).toEqual(['Anglais', 'Électronique'])
  await user.click(chips[1]!)
  await user.click(within(dialog).getByRole('checkbox', { name: 'Diodes' }))
  await user.click(create)

  expect(
    await dayButton('Décembre 2026', 'vendredi 18 décembre 2026, 1 échéance'),
  ).toBeInTheDocument()
  expect(await deadlineRepository.getDeadlines(TEST_USER_ID)).toEqual([
    expect.objectContaining({
      courseId: 'course-1',
      title: 'Partiel',
      date: '2026-12-18',
      chapterIds: ['chapter-1'],
    }),
  ])
})

test('the floating button proposes a date a week ahead, and a single course is already chosen', async () => {
  const { user } = renderApp({ ...base, courses: [testCourse()], path: '/calendar' })
  await user.click(await screen.findByText('Nouvelle échéance'))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle échéance' })
  expect(within(dialog).getByLabelText('Date')).toHaveValue('2026-12-16')
  expect(within(dialog).getByRole('button', { name: 'Électronique' })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
})
