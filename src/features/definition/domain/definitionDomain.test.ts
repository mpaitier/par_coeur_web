import {
  testChapter,
  testDefinitionText,
  testProgress,
  testLibraryEntry,
} from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import { completedLevels, isHalfway, nextLevel } from '../../learning/domain/entities/LearningLevel'
import {
  AddDefinitionUseCase,
  DeleteDefinitionUseCase,
  definitionsOfChapter,
  lastPracticedAt,
  UpdateDefinitionUseCase,
} from './usecases/DefinitionUseCases'

const definition = (overrides: Partial<Parameters<typeof testDefinitionText>[0]> = {}) => ({
  ...testDefinitionText(overrides),
  level: 'NOT_STARTED' as const,
  practiceDates: [] as number[],
})

test('the definitions of a chapter are sorted like a glossary', () => {
  const sorted = definitionsOfChapter(
    [
      definition({ id: '1', term: 'Zener' }),
      definition({ id: '2', term: 'électron' }),
      definition({ id: '3', term: 'Anode' }),
      definition({ id: '4', term: 'Autre', chapterId: 'other' }),
    ],
    'chapter-1',
  )
  expect(sorted.map((it) => it.term)).toEqual(['Anode', 'électron', 'Zener'])
})

test('the last practice is the most recent exercise', () => {
  expect(lastPracticedAt(definition())).toBeUndefined()
  expect(lastPracticedAt({ ...definition(), practiceDates: [5, 9, 2] })).toBe(9)
})

test('the levels follow LearningLevel.kt', () => {
  expect(completedLevels('LEVEL_2_FEW_BLANKS')).toBe(1)
  expect(isHalfway('LEVEL_2_FEW_BLANKS')).toBe(true)
  expect(nextLevel('LEVEL_3_MANY_BLANKS')).toBe('LEVEL_4')
  expect(nextLevel('LEVEL_4')).toBeNull()
})

test('a new definition is shared when its chapter is, without progress document', async () => {
  const { definitionRepository, chapterRepository, stores } = createTestRepositories({
    chapters: [testChapter({ isShared: true })],
  })
  const add = new AddDefinitionUseCase(definitionRepository, chapterRepository, () => 'new')
  expect(await add.execute(U, 'chapter-1', 'Diode', '  ')).toBeNull()
  expect(await add.execute(U, 'chapter-1', ' Diode ', ' Composant. ')).toMatchObject({
    id: 'new',
    term: 'Diode',
    content: 'Composant.',
    isPublic: true,
    isShared: true,
    level: 'NOT_STARTED',
  })
  expect(await stores.definitions.getAll(U)).toHaveLength(1)
  expect(await stores.progress.getAll(U)).toEqual([])
})

test('updating a definition keeps its level', async () => {
  const { definitionRepository } = createTestRepositories({
    definitions: [testDefinitionText()],
    progress: [testProgress({ level: 'LEVEL_2_MANY_BLANKS' })],
  })
  const update = new UpdateDefinitionUseCase(definitionRepository)
  expect(await update.execute(U, 'definition-1', '', 'x')).toBe(false)
  expect(await update.execute(U, 'definition-1', 'Diode PN', 'Jonction.')).toBe(true)
  expect((await definitionRepository.getDefinitions(U))[0]).toMatchObject({
    term: 'Diode PN',
    content: 'Jonction.',
    level: 'LEVEL_2_MANY_BLANKS',
  })
})

test('deleting a definition deletes its progress and library entry', async () => {
  const repositories = createTestRepositories({
    definitions: [testDefinitionText()],
    progress: [testProgress()],
    library: [
      testLibraryEntry({
        id: 'DEFINITION-definition-1',
        type: 'DEFINITION',
        itemId: 'definition-1',
      }),
    ],
  })
  await new DeleteDefinitionUseCase(
    repositories.definitionRepository,
    repositories.libraryEntryRepository,
  ).execute(U, 'definition-1')
  expect(await repositories.stores.definitions.getAll(U)).toEqual([])
  expect(await repositories.stores.progress.getAll(U)).toEqual([])
  expect(await repositories.stores.library.getAll(U)).toEqual([])
})
