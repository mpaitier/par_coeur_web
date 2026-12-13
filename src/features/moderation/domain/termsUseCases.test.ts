import { FakeTermsRepository } from '../../../test/FakeTermsRepository'
import { TERMS_VERSION } from './entities/TermsOfUse'
import { AcceptTermsUseCase, ObserveTermsAcceptanceUseCase } from './usecases/TermsUseCases'

test('the terms are needed until the current version is accepted', () => {
  const repository = new FakeTermsRepository(0)
  const answers: (boolean | null)[] = []
  new ObserveTermsAcceptanceUseCase(repository).execute('user-1', (it) => answers.push(it))
  new AcceptTermsUseCase(repository).execute('user-1')
  expect(answers).toEqual([true, false])
  expect(repository.calls).toEqual([`accept:${TERMS_VERSION}`])
})

test('an older version asks for the new terms', () => {
  const answers: (boolean | null)[] = []
  new ObserveTermsAcceptanceUseCase(new FakeTermsRepository(TERMS_VERSION - 1)).execute(
    'user-1',
    (it) => answers.push(it),
  )
  expect(answers).toEqual([true])
})

test('the answer stays unknown while the server has not answered', () => {
  const repository = new FakeTermsRepository(TERMS_VERSION)
  repository.unknown = true
  const answers: (boolean | null)[] = []
  new ObserveTermsAcceptanceUseCase(repository).execute('user-1', (it) => answers.push(it))
  expect(answers).toEqual([null])
})
