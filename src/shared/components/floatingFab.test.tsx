import { fireEvent, screen } from '@testing-library/react'
import { LocalStorageSettingsRepository } from '../../features/settings/data/repositories/LocalStorageSettingsRepository'
import { testChapter, testCourse, testDefinitionText, testYear } from '../../test/builders'
import { testUser } from '../../test/FakeAuthRepository'
import { renderApp } from '../../test/renderApp'

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter()],
  definitions: [testDefinitionText()],
}

const box = (left: number, top: number) =>
  ({ left, top, right: left + 200, bottom: top + 56, width: 200, height: 56 }) as DOMRect

test('each floating button is dragged on its own and sticks to the closest edge', async () => {
  renderApp({ ...base, path: '/courses/course-1' })
  const add = await screen.findByRole('button', { name: 'Nouveau chapitre' })
  const exercise = screen.getByRole('button', { name: 'Exercice' })
  const addWrapper = add.parentElement!
  // jsdom lays nothing out: the button is given a place in a 1024 x 768 window
  addWrapper.getBoundingClientRect = () => box(800, 690)
  fireEvent.pointerDown(add, { button: 0, clientX: 900, clientY: 700 })
  fireEvent.pointerMove(window, { clientX: 300, clientY: 500 })
  addWrapper.getBoundingClientRect = () => box(200, 490)
  fireEvent.pointerUp(window)
  // The click that ends the drag does not open the dialog
  fireEvent.click(add)
  expect(screen.queryByRole('dialog')).toBeNull()

  const bottom = window.innerHeight - 546
  expect(addWrapper.style.left).toBe('24px')
  expect(addWrapper.style.bottom).toBe(`${bottom}px`)
  // The exercise button stays where it was
  expect(exercise.parentElement!.style.right).toBe('24px')
  expect(exercise.parentElement!.style.bottom).toBe('92px')
  const settings = new LocalStorageSettingsRepository(localStorage)
  expect(settings.getFabPosition('add')).toEqual({ side: 'LEFT', bottom })
  expect(settings.getFabPosition('exercise')).toEqual({ side: 'RIGHT', bottom: 92 })

  // A plain click still presses the button
  fireEvent.click(add)
  expect(screen.getByRole('dialog', { name: 'Nouveau chapitre' })).toBeInTheDocument()
})

test('a stored place that makes no sense puts the button back in its corner', () => {
  localStorage.setItem('fab_positions', '{"add":{"side":"TOP","bottom":"a"},"exercise":3}')
  const settings = new LocalStorageSettingsRepository(localStorage)
  expect(settings.getFabPosition('add')).toEqual({ side: 'RIGHT', bottom: 24 })
  expect(settings.getFabPosition('exercise')).toEqual({ side: 'RIGHT', bottom: 92 })
})
