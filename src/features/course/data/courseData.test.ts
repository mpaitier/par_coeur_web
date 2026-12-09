import { InMemoryListStore } from '../../../core/storage/InMemoryListStore'
import { testDeadline, testDefinitionText, testProgress } from '../../../test/builders'
import { DeadlineRepositoryImpl } from '../../deadline/data/repositories/DeadlineRepositoryImpl'
import { definitionProgressMapping } from '../../definition/data/models/DefinitionModels'
import { DefinitionRepositoryImpl } from '../../definition/data/repositories/DefinitionRepositoryImpl'
import { courseMapping } from './models/CourseModel'

test('a course document is read with its defaults and written like CourseModel.kt', () => {
  const course = courseMapping.read('c', {
    name: 'Droit',
    teachers: [{ id: 't', name: 'M. Dupont' }, { name: 'no id' }],
    chapterSortOrder: 'SOMETHING_NEW',
  })
  expect(course).toMatchObject({
    name: 'Droit',
    color: -14575885,
    chapterSortOrder: 'CREATION',
    teachers: [{ id: 't', name: 'M. Dupont' }],
    isPublic: false,
    yearId: '',
    period: 0,
  })
  expect(course && courseMapping.write({ ...course, isPublic: true })).toMatchObject({
    isPublic: true,
    visibility: 'PUBLIC',
    teachers: [{ id: 't', name: 'M. Dupont' }],
  })
})

test('an unknown level reads as NOT_STARTED', () => {
  expect(definitionProgressMapping.read('d', { level: 'LEVEL_9' })?.level).toBe('NOT_STARTED')
})

test('definitions without progress are NOT_STARTED', async () => {
  const repository = new DefinitionRepositoryImpl(
    new InMemoryListStore({ u: [testDefinitionText(), testDefinitionText({ id: 'd2' })] }),
    new InMemoryListStore({ u: [testProgress()] }),
  )
  const levels = (await repository.getDefinitions('u')).map((it) => [it.id, it.level])
  expect(levels).toEqual([
    ['definition-1', 'LEVEL_4'],
    ['d2', 'NOT_STARTED'],
  ])
})

test('deleted chapters leave the deadlines', async () => {
  const store = new InMemoryListStore({ u: [testDeadline({ chapterIds: ['a', 'b'] })] })
  await new DeadlineRepositoryImpl(store).removeChapters('u', new Set(['a']))
  expect((await store.getAll('u'))[0]?.chapterIds).toEqual(['b'])
})
