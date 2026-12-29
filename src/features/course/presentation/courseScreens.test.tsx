import { screen, within } from '@testing-library/react'
import { todayIso } from '../../../core/utils/dates'
import {
  testChapter,
  testCourse,
  testDeadline,
  testDefinitionText,
  testProgress,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

const atPeriod = { user: testUser(), path: '/years/year-1/1', years: [testYear()] }

// An ISO date some days from today
const inDays = (days: number): string => {
  const date = new Date()
  date.setDate(date.getDate() + days)
  return todayIso(date)
}

test('a new course is created, then its teachers are offered', async () => {
  const { user, courseRepository } = renderApp(atPeriod)
  await user.click(await screen.findByRole('button', { name: 'Nouveau cours' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouveau cours' })
  expect(within(dialog).getByRole('button', { name: 'Créer' })).toBeDisabled()
  await user.type(within(dialog).getByLabelText('Nom du cours'), 'Chimie')
  await user.click(within(dialog).getByLabelText('Numéroter automatiquement les chapitres'))
  await user.click(within(dialog).getByRole('button', { name: 'Créer' }))

  const teachers = await screen.findByRole('dialog', { name: 'Profs du cours' })
  expect(
    within(teachers).getByText(/Facultatif : ajoute les profs de « Chimie »/),
  ).toBeInTheDocument()
  await user.type(within(teachers).getByLabelText('Nom du prof'), 'Mme Curie{Enter}')
  expect(await within(teachers).findByRole('button', { name: 'Mme Curie' })).toBeInTheDocument()
  await user.click(within(teachers).getByRole('button', { name: 'OK' }))

  expect(screen.getByRole('heading', { name: 'Chimie' })).toBeInTheDocument()
  expect(screen.getByText('Profs : Mme Curie')).toBeInTheDocument()
  const [course] = await courseRepository.getCourses(TEST_USER_ID)
  expect(course).toMatchObject({
    name: 'Chimie',
    numberedChapters: true,
    yearId: 'year-1',
    period: 1,
  })
})

test('a card shows the learned definitions, the visibility and the next deadline', async () => {
  renderApp({
    ...atPeriod,
    courses: [testCourse()],
    chapters: [testChapter()],
    definitions: [testDefinitionText(), testDefinitionText({ id: 'd2' })],
    progress: [testProgress()],
    deadlines: [
      testDeadline({ title: 'Partiel', date: inDays(9) }),
      testDeadline({ id: 'old', title: 'Ancien', date: inDays(-3) }),
    ],
  })
  const card = await screen.findByRole('article', { name: 'Électronique' })
  expect(within(card).getByText('Appris : 1 / 2 définitions')).toBeInTheDocument()
  expect(within(card).getByText('0 / 1 chapitre appris')).toBeInTheDocument()
  expect(within(card).getByText('Privé')).toBeInTheDocument()
  expect(within(card).getByText('Partiel')).toBeInTheDocument()
  expect(within(card).getByText('J-9')).toBeInTheDocument()
  expect(within(card).queryByText('Ancien')).not.toBeInTheDocument()
})

test('a course is renamed from its menu', async () => {
  const { user, courseRepository } = renderApp({ ...atPeriod, courses: [testCourse()] })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Électronique' }))
  await user.click(screen.getByRole('menuitem', { name: 'Modifier' }))
  const name = screen.getByLabelText('Nom du cours')
  await user.clear(name)
  await user.type(name, 'Électronique numérique{Enter}')
  expect(await screen.findByRole('heading', { name: 'Électronique numérique' })).toBeInTheDocument()
  expect((await courseRepository.getCourses(TEST_USER_ID))[0]?.name).toBe('Électronique numérique')
})

test('a course moves to a year created on the way', async () => {
  const { user, courseRepository, yearRepository } = renderApp({
    ...atPeriod,
    courses: [testCourse()],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Électronique' }))
  await user.click(screen.getByRole('menuitem', { name: 'Déplacer' }))
  const move = screen.getByRole('dialog', { name: 'Déplacer le cours' })
  await user.selectOptions(within(move).getByLabelText('Année'), 'Créer une année…')
  const create = screen.getByRole('dialog', { name: 'Nouvelle année' })
  await user.click(within(create).getByRole('button', { name: 'Niveau : L1' }))
  await user.click(within(create).getByRole('radio', { name: 'L2' }))
  await user.click(within(create).getByRole('button', { name: 'Créer' }))
  expect(
    await within(move).findByRole('option', { name: 'L2', selected: true }),
  ).toBeInTheDocument()
  await user.click(within(move).getByRole('radio', { name: 'S2' }))
  await user.click(within(move).getByRole('button', { name: 'Déplacer' }))

  expect(await screen.findByText('Aucun cours pour l’instant.')).toBeInTheDocument()
  const years = await yearRepository.getYears(TEST_USER_ID)
  const l2 = years.find((it) => it.level === 'SECOND')
  expect((await courseRepository.getCourses(TEST_USER_ID))[0]).toMatchObject({
    yearId: l2?.id,
    period: 2,
  })
})

test('a course is deleted with its chapters after confirmation', async () => {
  const { user, courseRepository, chapterRepository } = renderApp({
    ...atPeriod,
    courses: [testCourse()],
    chapters: [testChapter()],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour Électronique' }))
  await user.click(screen.getByRole('menuitem', { name: 'Supprimer' }))
  expect(screen.getByText(/sera supprimé, avec ses chapitres/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText('Aucun cours pour l’instant.')).toBeInTheDocument()
  expect(await courseRepository.getCourses(TEST_USER_ID)).toEqual([])
  expect(await chapterRepository.getChapters(TEST_USER_ID)).toEqual([])
})

test('the courses of no year cannot get new courses', async () => {
  renderApp({
    user: testUser(),
    path: '/unplaced',
    courses: [testCourse({ yearId: '', period: 0 })],
  })
  expect(await screen.findByRole('heading', { name: 'Électronique' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Nouveau cours' })).not.toBeInTheDocument()
})

test('a course counts its learned chapters, the empty ones left out', async () => {
  const course = (id: string, name: string) => testCourse({ id, name })
  renderApp({
    ...atPeriod,
    courses: [course('c1', 'Anatomie'), course('c2', 'Psychiatrie')],
    chapters: [
      testChapter({ id: 'a', courseId: 'c1' }),
      testChapter({ id: 'empty', courseId: 'c1' }),
      testChapter({ id: 'b', courseId: 'c2' }),
      testChapter({ id: 'c', courseId: 'c2' }),
    ],
    definitions: ['a', 'b', 'c'].map((id) => testDefinitionText({ id, chapterId: id })),
    progress: [testProgress({ definitionId: 'a' }), testProgress({ definitionId: 'b' })],
  })
  const all = within(await screen.findByRole('article', { name: 'Anatomie' }))
  expect(await all.findByText('Appris')).toBeInTheDocument()
  expect(all.getByText('1 / 1 chapitre appris')).toBeInTheDocument()
  const some = within(screen.getByRole('article', { name: 'Psychiatrie' }))
  expect(some.getByText('1 / 2 chapitres appris')).toBeInTheDocument()
  expect(some.queryByText('Appris')).not.toBeInTheDocument()
})
