import { screen } from '@testing-library/react'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp } from '../../../test/renderApp'

test('the deletion page is readable without an account, and leads to the sign in', async () => {
  const { user } = renderApp({ path: '/suppression-compte' })
  expect(await screen.findByRole('heading', { name: 'Supprimer son compte' })).toBeInTheDocument()
  expect(screen.getByText(/les fiches de la librairie/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'mpaitier.apps@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:mpaitier.apps@gmail.com',
  )
  await user.click(screen.getByRole('link', { name: 'Me connecter pour supprimer mon compte' }))
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/sign-in')
})

test('signed in, the deletion page opens the account tab of the settings', async () => {
  const { user } = renderApp({ path: '/suppression-compte', user: testUser() })
  await user.click(await screen.findByRole('link', { name: 'Ouvrir les paramètres du compte' }))
  expect(await screen.findByRole('button', { name: 'Supprimer mon compte' })).toBeInTheDocument()
  expect(window.location.search).toBe('?tab=account')
})

test('the deletion page does not ask to accept the terms first', async () => {
  renderApp({ path: '/suppression-compte', user: testUser(), termsVersion: 0 })
  expect(await screen.findByRole('heading', { name: 'Supprimer son compte' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/suppression-compte')
})

test('the deletion page links to the privacy policy of the site', async () => {
  renderApp({ path: '/suppression-compte' })
  expect(await screen.findByRole('link', { name: 'politique de confidentialité' })).toHaveAttribute(
    'href',
    '/confidentialite',
  )
})
