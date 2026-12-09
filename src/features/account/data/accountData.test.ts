import type { Profile } from '../domain/entities/Profile'
import type { ProfileDataSource } from './datasources/ProfileDataSource'
import { schoolKey } from './datasources/schoolKey'
import { readProfileModel } from './models/ProfileModel'
import { ProfileRepositoryImpl, toUsernameError } from './repositories/ProfileRepositoryImpl'

test.each([
  ['ISEN Nantes', 'isen-nantes'],
  ['  isen-nantes ', 'isen-nantes'],
  ['École Centrale (Lyon)', 'ecole-centrale-lyon'],
  ['!!!', ''],
])('schoolKey("%s") is "%s"', (name, key) => {
  expect(schoolKey(name)).toBe(key)
})

test('readProfileModel tolerates missing and wrong fields', () => {
  expect(readProfileModel({ username: 'Marie', school: 42, other: true })).toEqual({
    username: 'Marie',
    school: '',
    promo: '',
  })
})

test.each([
  [{ code: 'unavailable' }, 'NETWORK'],
  [{ code: 'permission-denied' }, 'UNKNOWN'],
  [new Error('boom'), 'UNKNOWN'],
])('toUsernameError(%o) is %s', (error, expected) => {
  expect(toUsernameError(error)).toBe(expected)
})

describe('ProfileRepositoryImpl.claimUsername', () => {
  const dataSource = (claim: () => Promise<boolean>): ProfileDataSource => ({
    observeProfile: () => () => {},
    observeNeedsSetup: () => () => {},
    save: () => {},
    claimUsername: claim,
  })

  test('a username owned by someone else is TAKEN', async () => {
    const repository = new ProfileRepositoryImpl(dataSource(() => Promise.resolve(false)))
    expect(await repository.claimUsername('u', 'Marie')).toEqual({ ok: false, error: 'TAKEN' })
  })

  test('offline gives NETWORK', async () => {
    const repository = new ProfileRepositoryImpl(
      dataSource(() => Promise.reject({ code: 'unavailable' })),
    )
    expect(await repository.claimUsername('u', 'Marie')).toEqual({ ok: false, error: 'NETWORK' })
  })
})

test('ProfileRepositoryImpl gives an empty profile when there is no document', () => {
  const repository = new ProfileRepositoryImpl({
    observeProfile: (_userId, listener) => {
      listener(null)
      return () => {}
    },
    observeNeedsSetup: () => () => {},
    save: () => {},
    claimUsername: () => Promise.resolve(true),
  })
  const listener = vi.fn<(profile: Profile) => void>()
  repository.observeProfile('u', listener)
  expect(listener).toHaveBeenCalledWith({ username: '', school: '', promo: '' })
})
