import { screen, within } from '@testing-library/react'
import { testCourse, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

test('the theme is chosen in the settings and kept in the browser', async () => {
  const { user } = renderApp({ user: testUser(), path: '/settings' })
  expect(await screen.findByRole('radio', { name: 'Comme l’appareil' })).toBeChecked()
  await user.click(screen.getByRole('radio', { name: 'Sombre' }))
  expect(document.documentElement.dataset.theme).toBe('dark')
  expect(localStorage.getItem('theme_mode')).toBe('DARK')
  await user.click(screen.getByRole('radio', { name: 'Clair' }))
  expect(document.documentElement.dataset.theme).toBe('light')
})

test('the profile tab saves a new username', async () => {
  const { user, profileRepository } = renderApp({ user: testUser(), path: '/settings?tab=account' })
  const username = await screen.findByLabelText('Nom d’utilisateur')
  await screen.findByDisplayValue('Marie')
  expect(screen.getByRole('button', { name: 'Enregistrer' })).toBeDisabled()
  await user.clear(username)
  await user.type(username, 'Marie_L')
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))
  expect(profileRepository.calls).toContain('claimUsername:Marie_L')
})

test('an unverified address can get its email again, and is updated on return', async () => {
  const { user, authRepository } = renderApp({
    user: testUser({ isEmailVerified: false }),
    path: '/settings?tab=account',
  })
  expect(await screen.findByText('Adresse pas encore vérifiée')).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Renvoyer l’e-mail de vérification' }))
  expect(await screen.findByText(/E-mail envoyé\. Après avoir cliqué/)).toBeInTheDocument()
  expect(authRepository.calls).toEqual(['refreshUser', 'sendEmailVerification'])
})

test('a Google account sets a password, the dialog checks the confirmation', async () => {
  const { user, authRepository } = renderApp({
    user: testUser({ providers: new Set(['GOOGLE']) }),
    path: '/settings?tab=account',
  })
  await user.click(await screen.findByRole('button', { name: 'Définir un mot de passe' }))
  const dialog = screen.getByRole('dialog', { name: 'Définir un mot de passe' })
  await user.type(within(dialog).getByLabelText('Mot de passe'), 'secret')
  await user.type(within(dialog).getByLabelText('Confirmer le mot de passe'), 'secrte')
  await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
  expect(within(dialog).getByText('Les mots de passe ne correspondent pas')).toBeInTheDocument()

  const confirmation = within(dialog).getByLabelText('Confirmer le mot de passe')
  await user.clear(confirmation)
  await user.type(confirmation, 'secret{Enter}')
  expect(await screen.findByText('Mot de passe enregistré')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(
    screen.getByText('La connexion par e-mail et mot de passe est active.'),
  ).toBeInTheDocument()
  expect(authRepository.calls).toContain('linkPassword:secret')
})

test('a password account gets an email to change its password', async () => {
  const { user, authRepository } = renderApp({ user: testUser(), path: '/settings?tab=account' })
  await user.click(
    await screen.findByRole('button', { name: 'Recevoir un e-mail pour changer le mot de passe' }),
  )
  expect(await screen.findByText(/le lien qu’il contient/)).toBeInTheDocument()
  expect(authRepository.calls).toContain('sendPasswordReset:marie@example.com')
})

test('deleting the account asks for the password, then removes everything', async () => {
  const { user, authRepository, courseRepository } = renderApp({
    user: testUser(),
    path: '/settings?tab=account',
    years: [testYear()],
    courses: [testCourse()],
  })
  await user.click(await screen.findByRole('button', { name: 'Supprimer mon compte' }))
  const dialog = screen.getByRole('dialog', { name: 'Supprimer le compte ?' })
  const remove = within(dialog).getByRole('button', { name: 'Supprimer' })
  expect(remove).toBeDisabled()

  authRepository.nextError = 'INVALID_CREDENTIALS'
  await user.type(within(dialog).getByLabelText('Mot de passe'), 'wrong')
  await user.click(remove)
  expect(await within(dialog).findByRole('alert')).toHaveTextContent(
    'E-mail ou mot de passe incorrect',
  )
  expect(await courseRepository.getCourses(TEST_USER_ID)).toHaveLength(1)

  await user.click(remove)
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  expect(await courseRepository.getCourses(TEST_USER_ID)).toEqual([])
  expect(authRepository.calls.slice(-2)).toEqual(['reauthenticate:wrong', 'deleteAccount'])
})

test('a Google account confirms the deletion with Google', async () => {
  const { user, authRepository } = renderApp({
    user: testUser({ providers: new Set(['GOOGLE']) }),
    path: '/settings?tab=account',
  })
  await user.click(await screen.findByRole('button', { name: 'Supprimer mon compte' }))
  const dialog = screen.getByRole('dialog', { name: 'Supprimer le compte ?' })
  expect(within(dialog).queryByLabelText('Mot de passe')).not.toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: 'Continuer avec Google' }))
  expect(await screen.findByRole('button', { name: 'Se connecter' })).toBeInTheDocument()
  expect(authRepository.calls).toContain('reauthenticate:google')
})

test('the settings have three tabs, each grouping titled parts', async () => {
  const { user } = renderApp({ user: testUser(), path: '/settings' })
  const tabs = await screen.findAllByRole('tab')
  expect(tabs.map((it) => it.textContent)).toEqual(['Préférences', 'Compte', 'Aide'])
  expect(screen.getByRole('heading', { level: 2, name: 'Apparence' })).toBeInTheDocument()

  await user.click(screen.getByRole('tab', { name: 'Compte' }))
  expect(window.location.search).toBe('?tab=account')
  const parts = screen.getAllByRole('heading', { level: 2 }).map((it) => it.textContent)
  expect(parts).toEqual(['Profil', 'Sauvegarde', 'Compte'])

  await user.click(screen.getByRole('tab', { name: 'Aide' }))
  expect(screen.getAllByRole('heading', { level: 2 }).map((it) => it.textContent)).toEqual([
    'Aide',
    'Confidentialité',
  ])
  await user.click(screen.getByRole('tab', { name: 'Préférences' }))
  expect(window.location.search).toBe('')
})

test('the addresses of the former tabs open the tab that holds them now', async () => {
  renderApp({ user: testUser(), path: '/settings?tab=privacy' })
  expect(await screen.findByRole('tab', { name: 'Aide' })).toHaveAttribute('aria-selected', 'true')
  expect(screen.getByRole('heading', { name: 'Auteurs bloqués' })).toBeInTheDocument()
})

test('the former profile tab opens the account tab', async () => {
  renderApp({ user: testUser(), path: '/settings?tab=profile' })
  expect(await screen.findByRole('tab', { name: 'Compte' })).toHaveAttribute(
    'aria-selected',
    'true',
  )
  expect(await screen.findByLabelText('Nom d’utilisateur')).toBeInTheDocument()
})
