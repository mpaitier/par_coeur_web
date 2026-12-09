import { FakeAuthRepository } from '../../../../test/FakeAuthRepository'
import { SendPasswordResetUseCase } from './SendPasswordResetUseCase'
import { SignInWithEmailUseCase } from './SignInWithEmailUseCase'
import { SignUpWithEmailUseCase } from './SignUpWithEmailUseCase'

describe('SignInWithEmailUseCase', () => {
  test('trims the address before signing in', async () => {
    const repository = new FakeAuthRepository()
    const result = await new SignInWithEmailUseCase(repository).execute(
      '  marie@example.com ',
      'secret',
    )
    expect(result.ok).toBe(true)
    expect(repository.calls).toEqual(['signInWithEmail:marie@example.com'])
  })

  test('refuses an empty field without calling the provider', async () => {
    const repository = new FakeAuthRepository()
    const result = await new SignInWithEmailUseCase(repository).execute('marie@example.com', '')
    expect(result).toEqual({ ok: false, error: 'INVALID_CREDENTIALS' })
    expect(repository.calls).toEqual([])
  })
})

describe('SignUpWithEmailUseCase', () => {
  test('refuses an invalid address', async () => {
    const repository = new FakeAuthRepository()
    const result = await new SignUpWithEmailUseCase(repository).execute('marie', 'secret')
    expect(result).toEqual({ ok: false, error: 'INVALID_EMAIL' })
    expect(repository.calls).toEqual([])
  })

  test('refuses a password under 6 characters', async () => {
    const repository = new FakeAuthRepository()
    const result = await new SignUpWithEmailUseCase(repository).execute(
      'marie@example.com',
      '12345',
    )
    expect(result).toEqual({ ok: false, error: 'WEAK_PASSWORD' })
  })

  test('creates the account otherwise', async () => {
    const repository = new FakeAuthRepository()
    const result = await new SignUpWithEmailUseCase(repository).execute(
      'marie@example.com',
      '123456',
    )
    expect(result.ok).toBe(true)
  })
})

describe('SendPasswordResetUseCase', () => {
  test('refuses an invalid address', async () => {
    const repository = new FakeAuthRepository()
    const result = await new SendPasswordResetUseCase(repository).execute('')
    expect(result).toEqual({ ok: false, error: 'INVALID_EMAIL' })
  })
})
