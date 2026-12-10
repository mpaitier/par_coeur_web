import { testCourse, testYear } from '../../../test/builders'
import { FakeAuthRepository, testUser } from '../../../test/FakeAuthRepository'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import { DeleteAccountUseCase, LinkPasswordUseCase } from './usecases/AccountUseCases'

test('a password shorter than 6 characters is refused before the provider', async () => {
  const auth = new FakeAuthRepository(testUser({ providers: new Set(['GOOGLE']) }))
  expect(await new LinkPasswordUseCase(auth).execute('abc')).toEqual({
    ok: false,
    error: 'WEAK_PASSWORD',
  })
  expect(auth.calls).toEqual([])
  expect((await new LinkPasswordUseCase(auth).execute('secret')).ok).toBe(true)
  expect(auth.calls).toEqual(['linkPassword:secret'])
})

test('deleting the account proves the identity, deletes the data, then the account', async () => {
  const auth = new FakeAuthRepository(testUser())
  const { userDataRepository, courseRepository, yearRepository } = createTestRepositories({
    years: [testYear()],
    courses: [testCourse()],
  })
  const result = await new DeleteAccountUseCase(auth, userDataRepository).execute(U, {
    kind: 'PASSWORD',
    password: 'secret',
  })
  expect(result.ok).toBe(true)
  expect(auth.calls).toEqual(['reauthenticate:secret', 'deleteAccount'])
  expect(await courseRepository.getCourses(U)).toEqual([])
  expect(await yearRepository.getYears(U)).toEqual([])
})

test('a wrong password deletes nothing, and a failed data deletion keeps the account', async () => {
  const auth = new FakeAuthRepository(testUser())
  const { userDataRepository, courseRepository } = createTestRepositories({
    courses: [testCourse()],
  })
  const deleteAccount = new DeleteAccountUseCase(auth, userDataRepository)

  auth.nextError = 'INVALID_CREDENTIALS'
  expect(await deleteAccount.execute(U, { kind: 'PASSWORD', password: 'wrong' })).toEqual({
    ok: false,
    error: 'INVALID_CREDENTIALS',
  })
  expect(await courseRepository.getCourses(U)).toHaveLength(1)

  const data = userDataRepository as unknown as { nextError: string }
  data.nextError = 'NETWORK'
  expect(await deleteAccount.execute(U, { kind: 'GOOGLE' })).toEqual({
    ok: false,
    error: 'NETWORK',
  })
  expect(auth.calls).not.toContain('deleteAccount')
})
