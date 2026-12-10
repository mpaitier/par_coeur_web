import { screen, within } from '@testing-library/react'
import { testUser } from '../test/FakeAuthRepository'
import { renderApp } from '../test/renderApp'

test('the menu marks the current screen, and closes with Escape or after a choice', async () => {
  const { user } = renderApp({ user: testUser(), path: '/' })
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
