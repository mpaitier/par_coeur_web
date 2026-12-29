import { screen, waitFor, within } from '@testing-library/react'
import { testChapter, testCourse, testYear } from '../test/builders'
import { TEST_LATEST_RELEASE_URL } from '../test/FakeAndroidAppRepository'
import { testUser } from '../test/FakeAuthRepository'
import { renderApp } from '../test/renderApp'

test('the menu marks the current screen, and closes with Escape or after a choice', async () => {
  const { user } = renderApp({ user: testUser(), path: '/accueil' })
  await user.click(await screen.findByRole('button', { name: 'Ouvrir le menu' }))
  const menu = screen.getByRole('dialog', { name: 'Par cœur' })
  expect(within(menu).getByRole('link', { name: 'Cours' })).toHaveAttribute('aria-current', 'page')
  expect(within(menu).getByRole('link', { name: 'Cours' })).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Ouvrir le menu' })).toHaveFocus()

  await user.click(screen.getByRole('button', { name: 'Ouvrir le menu' }))
  await user.click(screen.getByRole('link', { name: 'Paramètres' }))
  expect(await screen.findByRole('heading', { name: 'Paramètres' })).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Ouvrir le menu' }))
  expect(screen.getByRole('link', { name: 'Paramètres' })).toHaveAttribute('aria-current', 'page')
  await user.click(screen.getByRole('button', { name: 'Fermer le menu' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('the menu is in the bar of every screen of the app, next to the back arrow', async () => {
  const { user } = renderApp({
    user: testUser(),
    path: '/courses/course-1/deadlines',
    years: [testYear()],
    courses: [testCourse()],
  })
  expect(await screen.findByRole('link', { name: 'Retour' })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Ouvrir le menu' }))
  // Inside a course, the courses are the current screen
  expect(screen.getByRole('link', { name: 'Cours' })).toHaveAttribute('aria-current', 'page')
  await user.click(screen.getByRole('link', { name: 'Librairie' }))
  expect(await screen.findByRole('heading', { name: 'Librairie' })).toBeInTheDocument()
})

test('the sign in has no menu', async () => {
  renderApp({ path: '/sign-in' })
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: 'Ouvrir le menu' })).not.toBeInTheDocument()
})

test('"Cours" opens the tree of the years, periods, courses and chapters', async () => {
  const { user } = renderApp({
    user: testUser(),
    path: '/calendar',
    years: [testYear()],
    courses: [testCourse(), testCourse({ id: 'course-2', name: 'Optique', yearId: '' })],
    chapters: [
      testChapter({ title: 'Transistors', position: 1, createdAt: 2 }),
      testChapter({ id: 'chapter-2', title: 'Diodes', position: 0, createdAt: 1 }),
    ],
  })
  await user.click(await screen.findByRole('button', { name: 'Ouvrir le menu' }))
  const menu = screen.getByRole('dialog', { name: 'Par cœur' })
  expect(within(menu).queryByRole('list', { name: 'Années et cours' })).toBeNull()

  await user.click(within(menu).getByRole('button', { name: 'Déplier les cours' }))
  const tree = within(menu).getByRole('list', { name: 'Années et cours' })
  expect(within(tree).getByRole('link', { name: 'Sans année' })).toBeInTheDocument()
  await user.click(within(tree).getByRole('button', { name: 'Déplier L1' }))
  // S2 has no course: a link, nothing to open
  expect(within(tree).getByRole('link', { name: 'S2' })).toBeInTheDocument()
  expect(within(tree).queryByRole('button', { name: 'Déplier L1 · S2' })).toBeNull()
  await user.click(within(tree).getByRole('button', { name: 'Déplier L1 · S1' }))
  await user.click(within(tree).getByRole('button', { name: 'Déplier Électronique' }))
  // The chapters keep the order of the course: by creation here
  const chapters = within(tree)
    .getAllByRole('link')
    .map((it) => it.textContent)
    .filter((text) => text === 'Diodes' || text === 'Transistors')
  expect(chapters).toEqual(['Diodes', 'Transistors'])

  await user.click(within(tree).getByRole('link', { name: 'Transistors' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(window.location.pathname).toBe('/chapters/chapter-1')
})

test('inside a chapter, the tree is open down to its course', async () => {
  const { user } = renderApp({
    user: testUser(),
    path: '/chapters/chapter-1',
    years: [testYear()],
    courses: [testCourse()],
    chapters: [testChapter()],
  })
  await user.click(await screen.findByRole('button', { name: 'Ouvrir le menu' }))
  const tree = screen.getByRole('list', { name: 'Années et cours' })
  expect(within(tree).getByRole('link', { name: 'Diodes' })).toHaveAttribute('aria-current', 'page')
  await user.click(within(tree).getByRole('button', { name: 'Replier Électronique' }))
  expect(within(tree).queryByRole('link', { name: 'Diodes' })).toBeNull()
})

test('the menu links to the latest release of the Android app, in a new tab', async () => {
  const { user } = renderApp({ user: testUser(), path: '/accueil' })
  await user.click(await screen.findByRole('button', { name: 'Ouvrir le menu' }))
  const link = within(screen.getByRole('dialog', { name: 'Par cœur' })).getByRole('link', {
    name: 'Télécharger pour Android',
  })
  expect(link).toHaveAttribute('target', '_blank')
  await waitFor(() => expect(link).toHaveAttribute('href', TEST_LATEST_RELEASE_URL))
})
