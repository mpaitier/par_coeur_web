import { act, screen } from '@testing-library/react'
import { PROFILE_SETUP_WAIT_MILLIS } from '../../../navigation/guards'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp } from '../../../test/renderApp'

test('a new account goes through the profile step, then home', async () => {
  const { user, profileRepository, schoolRepository } = renderApp({
    path: '/sign-up',
    username: '',
  })
  await user.type(screen.getByLabelText('Adresse e-mail'), 'marie@example.com')
  await user.type(screen.getByLabelText('Mot de passe'), 'secret1')
  await user.type(screen.getByLabelText('Confirmer le mot de passe'), 'secret1')
  await user.click(screen.getByRole('button', { name: 'Créer mon compte' }))

  expect(await screen.findByRole('heading', { name: 'Ton profil' })).toBeInTheDocument()
  expect(window.location.pathname).toBe('/profile-setup')

  await user.type(screen.getByLabelText('Nom d’utilisateur'), 'Marie')
  await user.type(screen.getByLabelText('École'), 'ISEN Nantes')
  await user.type(screen.getByLabelText('Promo'), '2026')
  await user.click(screen.getByRole('button', { name: 'Terminer' }))

  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
  expect(window.location.pathname).toBe('/accueil')
  expect(profileRepository.calls).toEqual(['saveProfile:ISEN Nantes|2026', 'claimUsername:Marie'])
  expect(schoolRepository.schools).toEqual(['ISEN Nantes'])
})

test('an account without username is sent to the profile step', async () => {
  renderApp({ path: '/accueil', user: testUser(), username: '' })
  expect(await screen.findByRole('heading', { name: 'Ton profil' })).toBeInTheDocument()
})

test('Terminer stays disabled until a username is typed', async () => {
  renderApp({ path: '/profile-setup', user: testUser(), username: '' })
  expect(await screen.findByRole('button', { name: 'Terminer' })).toBeDisabled()
})

test('an invalid username is refused before asking the server', async () => {
  const { user, profileRepository } = renderApp({
    path: '/profile-setup',
    user: testUser(),
    username: '',
  })
  await user.type(await screen.findByLabelText('Nom d’utilisateur'), 'Mé')
  await user.click(screen.getByRole('button', { name: 'Terminer' }))
  expect(screen.getByText('Entre 3 et 20 caractères')).toBeInTheDocument()
  expect(profileRepository.calls).toEqual([])
})

test('a taken username shows the message and stays on the step', async () => {
  const { user, profileRepository } = renderApp({
    path: '/profile-setup',
    user: testUser(),
    username: '',
  })
  profileRepository.takenUsernames.add('Marie')
  await user.type(await screen.findByLabelText('Nom d’utilisateur'), 'Marie')
  await user.click(screen.getByRole('button', { name: 'Terminer' }))
  expect(await screen.findByText('Ce nom d’utilisateur est déjà pris')).toBeInTheDocument()
  expect(window.location.pathname).toBe('/profile-setup')
})

test('offline, the username cannot be reserved', async () => {
  const { user, profileRepository } = renderApp({
    path: '/profile-setup',
    user: testUser(),
    username: '',
  })
  profileRepository.nextError = 'NETWORK'
  await user.type(await screen.findByLabelText('Nom d’utilisateur'), 'Marie')
  await user.click(screen.getByRole('button', { name: 'Terminer' }))
  expect(
    await screen.findByText('Il faut être connecté à Internet pour choisir un nom d’utilisateur'),
  ).toBeInTheDocument()
})

test('known schools are suggested and can be picked', async () => {
  const { user } = renderApp({
    path: '/profile-setup',
    user: testUser(),
    username: '',
    schools: ['ISEN Nantes', 'ISEN Toulon', 'Université de Nantes'],
  })
  await user.type(await screen.findByLabelText('École'), 'isen')
  await user.click(screen.getByRole('button', { name: 'ISEN Toulon' }))
  expect(screen.getByLabelText('École')).toHaveValue('ISEN Toulon')
  expect(screen.queryByRole('list', { name: 'Écoles suggérées' })).not.toBeInTheDocument()
})

test('a user with a username cannot open the profile step', async () => {
  renderApp({ path: '/profile-setup', user: testUser() })
  expect(await screen.findByText(/Aucune année pour l’instant/)).toBeInTheDocument()
  expect(window.location.pathname).toBe('/accueil')
})

test('without an answer from the server, the app opens after the wait', async () => {
  vi.useFakeTimers()
  try {
    renderApp({ path: '/accueil', user: testUser(), username: '', setupUnknown: true })
    expect(screen.queryByText(/Aucune année pour l’instant/)).not.toBeInTheDocument()
    await act(() => vi.advanceTimersByTimeAsync(PROFILE_SETUP_WAIT_MILLIS))
    expect(screen.getByText(/Aucune année pour l’instant/)).toBeInTheDocument()
  } finally {
    vi.useRealTimers()
  }
})
