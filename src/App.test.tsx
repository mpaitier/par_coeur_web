import { screen } from '@testing-library/react'
import { renderApp } from './test/renderApp'

test('a signed-out visitor is sent to the sign in', async () => {
  renderApp({ path: '/accueil' })
  expect(await screen.findByRole('heading', { name: 'Par cœur' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/sign-in')
})

test('an unknown address goes back to the home', async () => {
  renderApp({ path: '/nowhere' })
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/sign-in')
})
