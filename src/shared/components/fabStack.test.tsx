import { fireEvent, screen } from '@testing-library/react'
import { LocalStorageSettingsRepository } from '../../features/settings/data/repositories/LocalStorageSettingsRepository'
import { testChapter, testCourse, testYear } from '../../test/builders'
import { testUser } from '../../test/FakeAuthRepository'
import { renderApp } from '../../test/renderApp'

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter()],
}

test('the floating buttons dragged to the left stick to the left edge, on every screen', async () => {
  renderApp({ ...base, path: '/courses/course-1' })
  const button = await screen.findByRole('button', { name: 'Nouveau chapitre' })
  const stack = button.parentElement!
  // jsdom lays nothing out: the stack is given a place in a 1024 x 768 window
  stack.getBoundingClientRect = () =>
    ({ left: 800, top: 680, right: 1000, bottom: 744, width: 200, height: 64 }) as DOMRect
  fireEvent.pointerDown(button, { button: 0, clientX: 900, clientY: 700 })
  fireEvent.pointerMove(window, { clientX: 300, clientY: 500 })
  stack.getBoundingClientRect = () =>
    ({ left: 200, top: 480, right: 400, bottom: 544, width: 200, height: 64 }) as DOMRect
  fireEvent.pointerUp(window)
  // The click that ends the drag does not open the dialog
  fireEvent.click(button)
  expect(screen.queryByRole('dialog')).toBeNull()

  expect(stack.style.left).toBe('24px')
  expect(stack.style.bottom).toBe(`${window.innerHeight - 544}px`)
  expect(new LocalStorageSettingsRepository(localStorage).getFabPosition()).toEqual({
    side: 'LEFT',
    bottom: window.innerHeight - 544,
  })

  // A plain click still presses the button
  fireEvent.click(button)
  expect(screen.getByRole('dialog', { name: 'Nouveau chapitre' })).toBeInTheDocument()
})

test('a stored place that makes no sense puts the buttons back bottom right', () => {
  localStorage.setItem('fab_position', '{"side":"TOP","bottom":"a"}')
  expect(new LocalStorageSettingsRepository(localStorage).getFabPosition()).toEqual({
    side: 'RIGHT',
    bottom: 24,
  })
})
