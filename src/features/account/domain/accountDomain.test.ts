import { FakeProfileRepository } from '../../../test/FakeProfileRepository'
import { FakeSchoolRepository } from '../../../test/FakeSchoolRepository'
import { ClaimUsernameUseCase } from './usecases/ClaimUsernameUseCase'
import { ObserveProfileSetupUseCase } from './usecases/ObserveProfileSetupUseCase'
import { SaveProfileUseCase } from './usecases/SaveProfileUseCase'
import { SuggestSchoolsUseCase } from './usecases/SuggestSchoolsUseCase'
import { validateUsername } from './usecases/usernameRules'

describe('validateUsername', () => {
  test.each([
    ['ab', 'TOO_SHORT'],
    ['a'.repeat(21), 'TOO_LONG'],
    ['Mathéo', 'INVALID_CHARACTERS'],
    ['marie curie', 'INVALID_CHARACTERS'],
    ['Marie_C.2-b', null],
    ['abc', null],
    ['a'.repeat(20), null],
  ])('"%s" gives %s', (username, expected) => {
    expect(validateUsername(username)).toBe(expected)
  })
})

describe('ClaimUsernameUseCase', () => {
  test('trims and reserves the username', async () => {
    const repository = new FakeProfileRepository()
    const result = await new ClaimUsernameUseCase(repository).execute('u', '  Marie ')
    expect(result.ok).toBe(true)
    expect(repository.calls).toEqual(['claimUsername:Marie'])
  })

  test('refuses an invalid username without asking the server', async () => {
    const repository = new FakeProfileRepository()
    const result = await new ClaimUsernameUseCase(repository).execute('u', 'é')
    expect(result).toEqual({ ok: false, error: 'TOO_SHORT' })
    expect(repository.calls).toEqual([])
  })
})

test('ObserveProfileSetupUseCase skips repeated values', () => {
  const repository = new FakeProfileRepository()
  const values: (boolean | null)[] = []
  new ObserveProfileSetupUseCase(repository).execute('u', (value) => values.push(value))
  repository.setProfile('u', { school: 'ISEN' })
  repository.setProfile('u', { username: 'Marie' })
  expect(values).toEqual([true, false])
})

describe('SaveProfileUseCase', () => {
  test('trims the fields and adds the school to the shared list', () => {
    const profiles = new FakeProfileRepository()
    const schools = new FakeSchoolRepository()
    new SaveProfileUseCase(profiles, schools).execute('u', ' ISEN Nantes ', ' 2026 ')
    expect(profiles.calls).toEqual(['saveProfile:ISEN Nantes|2026'])
    expect(schools.schools).toEqual(['ISEN Nantes'])
  })

  test('adds no school when the field is empty', () => {
    const schools = new FakeSchoolRepository()
    new SaveProfileUseCase(new FakeProfileRepository(), schools).execute('u', '  ', 'M1')
    expect(schools.schools).toEqual([])
  })
})

describe('SuggestSchoolsUseCase', () => {
  const suggest = new SuggestSchoolsUseCase()
  const schools = [
    'ISEN Nantes',
    'ISEN Toulon',
    'Université de Nantes',
    'École Centrale',
    'ISEN Nantes',
  ]

  test('nothing before two letters', () => {
    expect(suggest.execute(schools, 'n')).toEqual([])
  })

  test('names starting with the text first, case and accents ignored', () => {
    expect(suggest.execute(schools, 'NANT')).toEqual(['ISEN Nantes', 'Université de Nantes'])
    expect(suggest.execute(schools, 'univ')).toEqual(['Université de Nantes'])
    expect(suggest.execute(schools, 'ecole')).toEqual(['École Centrale'])
  })

  test('nothing once the name is typed exactly', () => {
    expect(suggest.execute(schools, 'isen toulon')).toEqual([])
  })

  test('at most five suggestions', () => {
    const many = ['ab1', 'ab2', 'ab3', 'ab4', 'ab5', 'ab6']
    expect(suggest.execute(many, 'ab')).toHaveLength(5)
  })
})
