import { testDefinitionText, testProgress } from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import { hasProgress } from '../../definition/domain/usecases/DefinitionUseCases'
import { ResetLearningUseCase } from './usecases/ResetLearningUseCase'

const repositories = () =>
  createTestRepositories({
    definitions: [
      testDefinitionText({ id: 'a', term: 'Anode' }),
      testDefinitionText({ id: 'b', term: 'Cathode' }),
      testDefinitionText({ id: 'c', term: 'Zener', chapterId: 'other' }),
    ],
    progress: [
      testProgress({ definitionId: 'a', level: 'LEVEL_4', practiceDates: [10] }),
      // Failed once: no level, but a practice to erase
      testProgress({ definitionId: 'b', level: 'NOT_STARTED', practiceDates: [20] }),
      testProgress({ definitionId: 'c', level: 'LEVEL_4', practiceDates: [30] }),
    ],
  })

test('resetting a definition erases its level and its history, not its text', async () => {
  const { definitionRepository, stores } = repositories()
  await new ResetLearningUseCase(definitionRepository).definition(U, 'a')
  expect((await definitionRepository.getDefinitions(U))[0]).toMatchObject({
    term: 'Anode',
    level: 'NOT_STARTED',
    practiceDates: [],
  })
  expect((await stores.progress.getAll(U)).map((it) => it.definitionId)).toEqual(['b', 'c'])
})

test('resetting a chapter leaves the other chapters', async () => {
  const { definitionRepository } = repositories()
  await new ResetLearningUseCase(definitionRepository).chapter(U, 'chapter-1')
  const definitions = await definitionRepository.getDefinitions(U)
  expect(definitions.filter(hasProgress).map((it) => it.id)).toEqual(['c'])
})
