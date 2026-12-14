import { screen, within } from '@testing-library/react'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp } from '../../../test/renderApp'
import { TERMS_VERSION } from '../domain/entities/TermsOfUse'
import { PRIVACY_POLICY_URL } from './components/PrivacyTab'

test('the terms come first, then the page that was asked for', async () => {
  const { user, termsRepository } = renderApp({
    path: '/library',
    user: testUser(),
    termsVersion: 0,
  })
  expect(await screen.findByRole('heading', { name: 'Conditions d’utilisation' })).toBeVisible()
  expect(window.location.pathname).toBe('/terms-acceptance')
  expect(screen.getByText(/au moins 16 ans pour créer un compte/)).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'J’accepte' }))
  expect(await screen.findByRole('heading', { name: 'Librairie' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/library')
  expect(termsRepository.calls).toEqual([`accept:${TERMS_VERSION}`])
})

test('the terms come before the profile step of a new account', async () => {
  const { user } = renderApp({ path: '/', user: testUser(), username: '', termsVersion: 0 })
  await user.click(await screen.findByRole('button', { name: 'J’accepte' }))
  expect(await screen.findByRole('heading', { name: 'Ton profil' })).toBeInTheDocument()
})

test('signing out is the other way out of the terms', async () => {
  const { user, termsRepository } = renderApp({ path: '/', user: testUser(), termsVersion: 0 })
  await user.click(await screen.findByRole('button', { name: 'Se déconnecter' }))
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  expect(termsRepository.calls).toEqual([])
})

test('terms already accepted are not asked again', async () => {
  renderApp({ path: '/terms-acceptance', user: testUser() })
  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
  expect(window.location.pathname).toBe('/')
})

test('the privacy tab opens the terms and the privacy policy', async () => {
  const { user } = renderApp({ path: '/settings?tab=privacy', user: testUser() })
  const documents = await screen.findByRole('region', { name: 'Documents' })
  expect(
    within(documents).getByRole('link', { name: 'Politique de confidentialité' }),
  ).toHaveAttribute('href', PRIVACY_POLICY_URL)
  await user.click(within(documents).getByRole('link', { name: 'Conditions d’utilisation' }))
  expect(await screen.findByText(/au moins 16 ans pour créer un compte/)).toBeInTheDocument()
  expect(window.location.pathname).toBe('/terms')
  expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute(
    'href',
    '/settings?tab=privacy',
  )
})

test('the terms give an e-mail address to write to, like on Android', async () => {
  renderApp({ path: '/terms', user: testUser() })
  expect(await screen.findByRole('link', { name: 'mpaitier.apps@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:mpaitier.apps@gmail.com',
  )
})
