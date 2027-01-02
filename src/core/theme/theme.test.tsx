import { screen } from '@testing-library/react'
import { testChapter, testCourse, testDefinitionText, testYear } from '../../test/builders'
import { testUser } from '../../test/FakeAuthRepository'
import { renderApp } from '../../test/renderApp'
import { courseColorScheme } from './courseColorScheme'

const BLUE = -14575885 // 0xFF2196F3
const root = () => document.documentElement

test('the course theme keeps the hue only, and a grey course stays grey', () => {
  const light = courseColorScheme(BLUE, false)
  expect(light['--rose']).toMatch(/^hsl\(206\.6 55\.0% 40\.0%\)$/)
  expect(light['--on-rose']).toBe('#ffffff')
  expect(courseColorScheme(BLUE, true)['--rose']).toMatch(/ 75\.0%\)$/)
  expect(courseColorScheme(-7_829_368, false)['--rose']).toBe('hsl(0.0 0.0% 40.0%)')
})

test('the saved theme is applied to the page', async () => {
  localStorage.setItem('theme_mode', 'DARK')
  renderApp({ user: testUser(), path: '/accueil' })
  expect(await screen.findByText('Par cœur')).toBeInTheDocument()
  expect(root().dataset.theme).toBe('dark')
})

test('the screens of a course take its colors, the others keep the site colors', async () => {
  const { user } = renderApp({
    user: testUser(),
    path: '/definitions/definition-1',
    years: [testYear()],
    courses: [testCourse({ color: BLUE })],
    chapters: [testChapter()],
    definitions: [testDefinitionText()],
  })
  expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument()
  expect(root().style.getPropertyValue('--rose')).toBe(courseColorScheme(BLUE, false)['--rose'])

  // Definition, then chapter, then course: the courses of the period are outside
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('tab', { name: 'Définitions' })).toBeInTheDocument()
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('button', { name: 'Trier les chapitres' })).toBeInTheDocument()
  expect(root().style.getPropertyValue('--rose')).not.toBe('')
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('article', { name: /Électronique/ })).toBeInTheDocument()
  expect(root().style.getPropertyValue('--rose')).toBe('')
})
