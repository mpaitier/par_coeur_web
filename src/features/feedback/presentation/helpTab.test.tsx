import { screen } from '@testing-library/react'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

test('a bug report is sent from the help tab, with the address only when agreed', async () => {
  const { user, stores } = renderApp({ user: testUser(), path: '/settings?tab=help' })
  const send = await screen.findByRole('button', { name: 'Envoyer' })
  expect(send).toBeDisabled()

  await user.type(screen.getByLabelText('Objet'), 'Bouton bloqué')
  await user.type(
    screen.getByLabelText('Ce qui ne marche pas, et comment le reproduire'),
    'Le bouton ne répond pas.',
  )
  expect(screen.getByText('13 / 100')).toBeInTheDocument()
  await user.click(screen.getByRole('checkbox', { name: /recontacté à marie@example.com/ }))
  await user.click(send)

  expect(await screen.findByText('Merci, ton retour est bien parti.')).toBeInTheDocument()
  const [feedback] = await stores.feedback.getAll(TEST_USER_ID)
  expect(feedback).toEqual(
    expect.objectContaining({
      type: 'BUG',
      subject: 'Bouton bloqué',
      message: 'Le bouton ne répond pas.',
      contactEmail: 'marie@example.com',
    }),
  )
  expect(feedback?.device.appVersion).toMatch(/^site web \d/)
  // The form starts again, on the same type
  expect(screen.getByLabelText('Objet')).toHaveValue('')
})

test('an idea without the box checked goes without the address', async () => {
  const { user, stores } = renderApp({ user: testUser(), path: '/settings?tab=help' })
  await user.click(await screen.findByRole('radio', { name: 'Proposer une idée' }))
  await user.type(screen.getByLabelText('Objet'), 'Mode examen')
  await user.type(screen.getByLabelText('Ton idée, en détail'), 'Un minuteur.')
  await user.click(screen.getByRole('button', { name: 'Envoyer' }))
  await screen.findByText('Merci, ton retour est bien parti.')
  const [feedback] = await stores.feedback.getAll(TEST_USER_ID)
  expect(feedback).toEqual(expect.objectContaining({ type: 'IDEA', contactEmail: '' }))
})

test('the help tab gives the version of the site and the contact address', async () => {
  renderApp({ user: testUser(), path: '/settings?tab=help' })
  expect(await screen.findByText(/^Par cœur, site web \d/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Écrire à mpaitier.apps@gmail.com' })).toHaveAttribute(
    'href',
    'mailto:mpaitier.apps@gmail.com',
  )
})
