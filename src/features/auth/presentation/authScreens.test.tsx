import { screen } from '@testing-library/react'
import { renderApp } from '../../../test/renderApp'
import { testUser } from '../../../test/FakeAuthRepository'

test('signing in opens the home', async () => {
  const { user } = renderApp({ path: '/sign-in' })
  await user.type(screen.getByLabelText('Adresse e-mail'), 'marie@example.com')
  await user.type(screen.getByLabelText('Mot de passe'), 'secret')
  await user.click(screen.getByRole('button', { name: 'Se connecter' }))
  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
  expect(window.location.pathname).toBe('/accueil')
})

test('a wrong password shows the message of the app', async () => {
  const { user, authRepository } = renderApp({ path: '/sign-in' })
  authRepository.nextError = 'INVALID_CREDENTIALS'
  await user.type(screen.getByLabelText('Adresse e-mail'), 'marie@example.com')
  await user.type(screen.getByLabelText('Mot de passe'), 'wrong')
  await user.click(screen.getByRole('button', { name: 'Se connecter' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('E-mail ou mot de passe incorrect')
})

test('closing the Google window shows no error', async () => {
  const { user, authRepository } = renderApp({ path: '/sign-in' })
  authRepository.nextError = 'CANCELLED'
  await user.click(screen.getByRole('button', { name: 'Continuer avec Google' }))
  expect(authRepository.calls).toEqual(['signInWithGoogle'])
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})

test('the reset email confirms the address', async () => {
  const { user } = renderApp({ path: '/sign-in' })
  await user.type(screen.getByLabelText('Adresse e-mail'), ' marie@example.com')
  await user.click(screen.getByRole('button', { name: 'Mot de passe oublié ?' }))
  expect(await screen.findByRole('status')).toHaveTextContent(
    'E-mail de réinitialisation envoyé à marie@example.com',
  )
})

test('sign up checks that both passwords match', async () => {
  const { user, authRepository } = renderApp({ path: '/sign-up' })
  await user.type(screen.getByLabelText('Adresse e-mail'), 'marie@example.com')
  await user.type(screen.getByLabelText('Mot de passe'), 'secret1')
  await user.type(screen.getByLabelText('Confirmer le mot de passe'), 'secret2')
  await user.click(screen.getByRole('button', { name: 'Créer mon compte' }))
  expect(screen.getByText('Les mots de passe ne correspondent pas')).toBeInTheDocument()
  expect(authRepository.calls).toEqual([])
})

test('a new account with a username lands on the home', async () => {
  const { user } = renderApp({ path: '/sign-up' })
  await user.type(screen.getByLabelText('Adresse e-mail'), 'marie@example.com')
  await user.type(screen.getByLabelText('Mot de passe'), 'secret1')
  await user.type(screen.getByLabelText('Confirmer le mot de passe'), 'secret1')
  await user.click(screen.getByRole('button', { name: 'Créer mon compte' }))
  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
})

test('a signed-in user skips the sign in, and can sign out', async () => {
  const { user } = renderApp({ path: '/sign-in', user: testUser() })
  await user.click(await screen.findByRole('button', { name: 'Ouvrir le menu' }))
  await user.click(screen.getByRole('link', { name: 'Paramètres' }))
  await user.click(screen.getByRole('tab', { name: 'Compte' }))
  await user.click(screen.getByRole('button', { name: 'Se déconnecter' }))
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
})

test('the sign-in screen links to the page that presents the site', () => {
  renderApp({ path: '/sign-in' })
  expect(screen.getByRole('link', { name: 'C’est quoi, Par cœur ?' })).toHaveAttribute('href', '/')
})

test('the landing page knows whether someone is signed in', async () => {
  const { user } = renderApp({ path: '/sign-in' })
  expect(localStorage.getItem('signed_in')).toBeNull()
  await user.type(screen.getByLabelText('Adresse e-mail'), 'marie@example.com')
  await user.type(screen.getByLabelText('Mot de passe'), 'secret')
  await user.click(screen.getByRole('button', { name: 'Se connecter' }))
  await screen.findByText(/Aucune année pour l’instant/)
  expect(localStorage.getItem('signed_in')).not.toBeNull()

  await user.click(screen.getByRole('button', { name: 'Ouvrir le menu' }))
  await user.click(screen.getByRole('link', { name: 'Paramètres' }))
  await user.click(await screen.findByRole('tab', { name: 'Compte' }))
  await user.click(screen.getByRole('button', { name: 'Se déconnecter' }))
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  expect(localStorage.getItem('signed_in')).toBeNull()
})
