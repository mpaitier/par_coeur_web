import type { Feedback } from './entities/Feedback'
import { SendFeedbackUseCase } from './usecases/SendFeedbackUseCase'

const DEVICE = { appVersion: 'site web 0.1.0', androidVersion: '', device: 'Firefox 150 · Linux' }

function sender() {
  const sent: Feedback[] = []
  const useCase = new SendFeedbackUseCase(
    { addFeedback: (_userId, feedback) => Promise.resolve(void sent.push(feedback)) },
    DEVICE,
    () => 'feedback-1',
    () => 1_000,
  )
  return { sent, useCase }
}

test('a feedback is trimmed, cut to the limits and sent with the device', async () => {
  const { sent, useCase } = sender()
  const ok = await useCase.execute('user-1', 'IDEA', `  ${'a'.repeat(150)} `, ' Une idée \n', null)
  expect(ok).toBe(true)
  expect(sent).toEqual([
    {
      id: 'feedback-1',
      type: 'IDEA',
      subject: 'a'.repeat(100),
      message: 'Une idée',
      contactEmail: '',
      device: DEVICE,
      createdAt: 1_000,
    },
  ])
})

test('the address only goes with the feedback when given', async () => {
  const { sent, useCase } = sender()
  await useCase.execute('user-1', 'BUG', 'Objet', 'Message', ' marie@example.com ')
  expect(sent[0]?.contactEmail).toBe('marie@example.com')
})

test('a feedback without a subject or a message is not sent', async () => {
  const { sent, useCase } = sender()
  expect(await useCase.execute('user-1', 'BUG', '  ', 'Message', null)).toBe(false)
  expect(await useCase.execute('user-1', 'BUG', 'Objet', ' \n ', null)).toBe(false)
  expect(sent).toEqual([])
})
