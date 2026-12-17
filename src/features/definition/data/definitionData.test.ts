import { InMemoryListStore } from '../../../core/storage/InMemoryListStore'
import type { NewDefinition } from '../domain/entities/Definition'
import { testDefinitionText } from '../../../test/builders'
import { definitionTextMapping, type DefinitionText } from './models/DefinitionModels'
import { DefinitionRepositoryImpl } from './repositories/DefinitionRepositoryImpl'

const newDefinition = (id: string, term: string): NewDefinition => ({
  id,
  chapterId: 'c',
  term,
  content: '…',
  isPublic: true,
  isShared: false,
  sourceId: '',
  images: [],
  level: 'NOT_STARTED',
  practiceDates: [],
})

// Same cases as DefinitionRepositoryImplTest.kt
describe('the creation time of the definitions', () => {
  let now = 1_000
  let texts: InMemoryListStore<DefinitionText>
  let repository: DefinitionRepositoryImpl

  beforeEach(() => {
    now = 1_000
    texts = new InMemoryListStore<DefinitionText>()
    repository = new DefinitionRepositoryImpl(texts, new InMemoryListStore(), () => now)
  })

  const createdAt = async () =>
    new Map((await repository.getDefinitions('u')).map((it) => [it.id, it.createdAt]))

  test('a new definition records its creation time', async () => {
    const added = await repository.addDefinition('u', newDefinition('a', 'Atome'))

    expect(added.createdAt).toBe(1_000)
    expect((await createdAt()).get('a')).toBe(1_000)
  })

  test('definitions added within the same millisecond keep their order', async () => {
    await repository.addDefinition('u', newDefinition('n', 'Noyau'))
    await repository.addDefinitions('u', [
      newDefinition('a', 'Atome'),
      newDefinition('e', 'Électron'),
    ])

    expect(await createdAt()).toEqual(
      new Map([
        ['n', 1_000],
        ['a', 1_001],
        ['e', 1_002],
      ]),
    )
  })

  test('a later clock is used as it is', async () => {
    await repository.addDefinition('u', newDefinition('n', 'Noyau'))
    now = 5_000
    await repository.addDefinition('u', newDefinition('a', 'Atome'))

    expect((await createdAt()).get('a')).toBe(5_000)
  })

  test('the creation time is kept when the text changes', async () => {
    await repository.addDefinition('u', newDefinition('a', 'Atome'))
    await repository.updateDefinition('u', 'a', 'Mitose', 'Division en deux')

    expect((await texts.getAll('u'))[0]?.createdAt).toBe(1_000)
  })
})

test('a definition written before the creation time was recorded reads 0', () => {
  expect(definitionTextMapping.read('d', { term: 'Atome' })?.createdAt).toBe(0)
  expect(definitionTextMapping.write(testDefinitionText({ createdAt: 42 }))).toMatchObject({
    createdAt: 42,
  })
})
