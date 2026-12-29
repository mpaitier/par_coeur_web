import { screen, within } from '@testing-library/react'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp } from '../../../test/renderApp'
import { TERMS_VERSION } from '../domain/entities/TermsOfUse'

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
  const { user } = renderApp({ path: '/accueil', user: testUser(), username: '', termsVersion: 0 })
  await user.click(await screen.findByRole('button', { name: 'J’accepte' }))
  expect(await screen.findByRole('heading', { name: 'Ton profil' })).toBeInTheDocument()
})

test('signing out is the other way out of the terms', async () => {
  const { user, termsRepository } = renderApp({
    path: '/accueil',
    user: testUser(),
    termsVersion: 0,
  })
  await user.click(await screen.findByRole('button', { name: 'Se déconnecter' }))
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  expect(termsRepository.calls).toEqual([])
})

test('terms already accepted are not asked again', async () => {
  renderApp({ path: '/terms-acceptance', user: testUser() })
  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
  expect(window.location.pathname).toBe('/accueil')
})

test('the privacy tab opens the terms and the privacy policy', async () => {
  const { user } = renderApp({ path: '/settings?tab=help', user: testUser() })
  const documents = await screen.findByRole('region', { name: 'Documents' })
  await user.click(within(documents).getByRole('link', { name: 'Politique de confidentialité' }))
  expect(await screen.findByText('Données enregistrées')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/confidentialite')
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  const back = await screen.findByRole('region', { name: 'Documents' })
  await user.click(within(back).getByRole('link', { name: 'Conditions d’utilisation' }))
  expect(await screen.findByText(/au moins 16 ans pour créer un compte/)).toBeInTheDocument()
  expect(window.location.pathname).toBe('/terms')
  expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute('href', '/settings?tab=help')
})

test('the terms give an e-mail address to write to, like on Android', async () => {
  renderApp({ path: '/terms', user: testUser() })
  expect(await screen.findByRole('link', { name: 'mpaitier.apps@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:mpaitier.apps@gmail.com',
  )
})

test('the privacy policy is readable without an account, and leads to the sign in', async () => {
  const { user } = renderApp({ path: '/confidentialite' })
  expect(
    await screen.findByRole('heading', { level: 1, name: 'Politique de confidentialité' }),
  ).toBeInTheDocument()
  expect(screen.getByText('Supprimer ses données')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'mpaitier.apps@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:mpaitier.apps@gmail.com',
  )
  // The title is in the bar only
  expect(screen.getAllByText('Politique de confidentialité')).toHaveLength(1)
  await user.click(screen.getByRole('link', { name: 'Retour' }))
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
})

test('the privacy policy does not ask to accept the terms first', async () => {
  renderApp({ path: '/confidentialite', user: testUser(), termsVersion: 0 })
  expect(await screen.findByText('Qui peut voir quoi')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/confidentialite')
})
