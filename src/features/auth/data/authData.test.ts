import { AuthException } from '../domain/entities/AuthError'
import type { AuthDataSource } from './datasources/AuthDataSource'
import { toAuthError } from './datasources/firebaseAuthErrors'
import { toUser } from './mappers/userMapper'
import { AuthRepositoryImpl } from './repositories/AuthRepositoryImpl'

describe('toAuthError', () => {
  test.each([
    ['auth/invalid-credential', 'INVALID_CREDENTIALS'],
    ['auth/email-already-in-use', 'EMAIL_ALREADY_USED'],
    ['auth/weak-password', 'WEAK_PASSWORD'],
    ['auth/network-request-failed', 'NETWORK'],
    ['auth/popup-closed-by-user', 'CANCELLED'],
    ['auth/popup-blocked', 'POPUP_BLOCKED'],
    ['auth/something-new', 'UNKNOWN'],
  ])('%s gives %s', (code, expected) => {
    expect(toAuthError({ code })).toBe(expected)
  })

  test('anything without a code is unknown', () => {
    expect(toAuthError(new Error('boom'))).toBe('UNKNOWN')
    expect(toAuthError(null)).toBe('UNKNOWN')
  })
})

test('toUser keeps the known providers only', () => {
  const user = toUser({
    id: 'u',
    email: null,
    isEmailVerified: false,
    providerIds: ['password', 'google.com', 'github.com'],
  })
  expect([...user.providers]).toEqual(['PASSWORD', 'GOOGLE'])
})

describe('AuthRepositoryImpl', () => {
  const dataSource = (signIn: () => Promise<never>): AuthDataSource => ({
    observeCurrentUser: () => () => {},
    signInWithEmail: signIn,
    signUpWithEmail: signIn,
    signInWithGoogle: signIn,
    sendPasswordReset: () => Promise.resolve(),
    signOut: () => Promise.resolve(),
    refreshUser: () => Promise.resolve(),
    sendEmailVerification: () => Promise.resolve(),
    linkPassword: signIn,
    reauthenticate: signIn,
    deleteAccount: () => Promise.resolve(),
  })

  test('turns an AuthException into a failure', async () => {
    const repository = new AuthRepositoryImpl(
      dataSource(() => Promise.reject(new AuthException('NETWORK'))),
    )
    expect(await repository.signInWithEmail('a@b.fr', 'x')).toEqual({ ok: false, error: 'NETWORK' })
  })

  test('lets other errors through', async () => {
    const repository = new AuthRepositoryImpl(
      dataSource(() => Promise.reject(new TypeError('bug'))),
    )
    await expect(repository.signInWithGoogle()).rejects.toThrow(TypeError)
  })

  test('the account actions fail the same way', async () => {
    const repository = new AuthRepositoryImpl(
      dataSource(() => Promise.reject(new AuthException('REQUIRES_RECENT_LOGIN'))),
    )
    expect(await repository.linkPassword('secret')).toEqual({
      ok: false,
      error: 'REQUIRES_RECENT_LOGIN',
    })
  })
})
