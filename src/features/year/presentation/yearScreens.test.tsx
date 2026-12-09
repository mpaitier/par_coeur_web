import { screen, within } from '@testing-library/react'
import { testCourse, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

const signedIn = { user: testUser() }

test('without years, the home invites to create one', async () => {
  renderApp(signedIn)
  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
})

test('a new year appears with its periods', async () => {
  const { user, yearRepository } = renderApp(signedIn)
  await user.click(await screen.findByRole('button', { name: 'Nouvelle année' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle année' })
  await user.click(within(dialog).getByRole('button', { name: 'Niveau : L1' }))
  await user.click(within(dialog).getByRole('radio', { name: '3e année' }))
  await user.click(within(dialog).getByRole('radio', { name: 'Trimestres' }))
  await user.click(within(dialog).getByRole('button', { name: 'Créer' }))

  expect(await screen.findByRole('heading', { name: '3e année · 0 cours' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: '3e année · T3' })).toBeInTheDocument()
  const [year] = await yearRepository.getYears(TEST_USER_ID)
  expect(year).toMatchObject({ level: 'THIRD', naming: 'YEAR', periodType: 'TRIMESTER' })
})

test('the color of a new year can be chosen and is remembered', async () => {
  const { user, yearRepository } = renderApp(signedIn)
  await user.click(await screen.findByRole('button', { name: 'Nouvelle année' }))
  await user.click(screen.getByRole('button', { name: 'Changer la couleur de l’année' }))
  const picker = screen.getByRole('dialog', { name: 'Choisir une couleur' })
  const hex = within(picker).getByLabelText('Code (#RRGGBB)')
  await user.clear(hex)
  await user.type(hex, '#123456')
  await user.click(within(picker).getByRole('button', { name: 'OK' }))
  await user.click(screen.getByRole('button', { name: 'Créer' }))

  await screen.findByRole('heading', { name: 'L1 · 0 cours' })
  const [year] = await yearRepository.getYears(TEST_USER_ID)
  expect(year?.color).toBe(0xff123456 | 0)
  expect(JSON.parse(localStorage.getItem('recent_colors') ?? '[]')).toEqual([0xff123456 | 0])
})

test('the cards count the courses of each period', async () => {
  renderApp({
    ...signedIn,
    years: [testYear()],
    courses: [
      testCourse({ id: 'a', period: 1 }),
      testCourse({ id: 'b', period: 2 }),
      testCourse({ id: 'c', period: 2 }),
      testCourse({ id: 'old', yearId: '', period: 0 }),
    ],
  })
  expect(await screen.findByRole('heading', { name: 'L1 · 3 cours' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Sans année' })).toBeInTheDocument()
})

test('editing a year to trimesters moves its courses', async () => {
  const { user, courseRepository } = renderApp({
    ...signedIn,
    years: [testYear()],
    courses: [testCourse({ period: 2 })],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour L1' }))
  await user.click(screen.getByRole('menuitem', { name: 'Modifier' }))
  await user.click(screen.getByRole('radio', { name: 'Trimestres' }))
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

  expect(await screen.findByRole('link', { name: 'L1 · T3' })).toBeInTheDocument()
  const [course] = await courseRepository.getCourses(TEST_USER_ID)
  expect(course?.period).toBe(3)
})

test('an empty year is deleted after confirmation', async () => {
  const { user } = renderApp({ ...signedIn, years: [testYear()] })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour L1' }))
  await user.click(screen.getByRole('menuitem', { name: 'Supprimer' }))
  await user.click(screen.getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
})

test('a year with courses is deleted with them', async () => {
  const { user, yearRepository, courseRepository } = renderApp({
    ...signedIn,
    years: [testYear()],
    courses: [testCourse()],
  })
  await user.click(await screen.findByRole('button', { name: 'Plus d’actions pour L1' }))
  await user.click(screen.getByRole('menuitem', { name: 'Supprimer' }))
  expect(screen.getByText(/avec ses 1 cours/)).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Supprimer' }))
  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
  expect(await yearRepository.getYears(TEST_USER_ID)).toEqual([])
  expect(await courseRepository.getCourses(TEST_USER_ID)).toEqual([])
})

test('a period opens its courses and becomes the last place', async () => {
  const { user } = renderApp({
    ...signedIn,
    years: [testYear()],
    courses: [
      testCourse({ id: 'b', name: 'Mécanique' }),
      testCourse({ id: 'a', name: 'algèbre' }),
      testCourse({ id: 'c', name: 'Chimie', period: 2 }),
    ],
  })
  await user.click(await screen.findByRole('link', { name: 'L1 · S1' }))
  expect(await screen.findByRole('heading', { name: 'L1 · S1' })).toBeInTheDocument()
  const names = screen.getAllByRole('heading', { level: 2 }).map((item) => item.textContent)
  expect(names).toEqual(['algèbre', 'Mécanique'])
  expect(JSON.parse(localStorage.getItem('last_place') ?? 'null')).toEqual({
    yearId: 'year-1',
    period: 1,
  })
})

test('the site reopens the last place, and going back to the years forgets it', async () => {
  localStorage.setItem('last_place', JSON.stringify({ yearId: 'year-1', period: 2 }))
  const { user } = renderApp({ ...signedIn, years: [testYear()] })
  expect(await screen.findByRole('heading', { name: 'L1 · S2' })).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('heading', { name: 'L1 · 0 cours' })).toBeInTheDocument()
  expect(localStorage.getItem('last_place')).toBeNull()
})

test('a deleted year or a wrong period sends back to the years', async () => {
  renderApp({ ...signedIn, path: '/years/missing/1', years: [testYear()] })
  expect(await screen.findByRole('heading', { name: 'L1 · 0 cours' })).toBeInTheDocument()
})

test('a period that does not exist in the year sends back to the years', async () => {
  renderApp({ ...signedIn, path: '/years/year-1/3', years: [testYear()] })
  expect(await screen.findByRole('heading', { name: 'L1 · 0 cours' })).toBeInTheDocument()
})

test('the courses of no year have their own page', async () => {
  const { user } = renderApp({
    ...signedIn,
    courses: [testCourse({ yearId: '', period: 0, name: 'Ancien cours' })],
  })
  await user.click(await screen.findByRole('link', { name: /Sans année/ }))
  expect(await screen.findByText('Ancien cours')).toBeInTheDocument()
})
