import {
  testChapter,
  testCourse,
  testDeadline,
  testDefinitionText,
  testLibraryEntry,
} from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import { upcomingDeadlines } from '../../deadline/domain/usecases/NextDeadlines'
import {
  chapterNumbers,
  chapterTitle,
  groupByTeacher,
  moveInOrder,
  sortChapters,
} from './usecases/ChapterOrder'
import {
  AddChapterUseCase,
  ReorderChaptersUseCase,
  SetChapterTeachersUseCase,
} from './usecases/ChapterUseCases'
import { DeleteChaptersUseCase } from './usecases/DeleteChaptersUseCase'

const chapters = [
  testChapter({ id: 'b', title: 'Bobines', position: 3, createdAt: 1 }),
  testChapter({ id: 'a', title: 'Amplis', position: 1, createdAt: 3 }),
  testChapter({ id: 'e', title: 'Électricité', position: 5, createdAt: 2 }),
]

test('chapters sort by creation, by title in French order, or by number', () => {
  const ids = (order: Parameters<typeof sortChapters>[1]) =>
    sortChapters(chapters, order).map((it) => it.id)
  expect(ids('CREATION')).toEqual(['b', 'e', 'a'])
  expect(ids('ALPHABETICAL')).toEqual(['a', 'b', 'e'])
  expect(ids('NUMBER')).toEqual(['a', 'b', 'e'])
})

test('numbers have no gap even when positions do', () => {
  const numbers = chapterNumbers(chapters)
  expect([numbers.get('a'), numbers.get('b'), numbers.get('e')]).toEqual([1, 2, 3])
  expect(chapterTitle(chapters[0]!, 2)).toBe('2. Bobines')
  expect(chapterTitle(chapters[0]!, undefined)).toBe('Bobines')
})

test('moving in the order stops at both ends', () => {
  expect(moveInOrder(['a', 'b', 'c'], 'c', -1)).toEqual(['a', 'c', 'b'])
  expect(moveInOrder(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c'])
  expect(moveInOrder(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c'])
})

test('a new chapter goes last and is shared when its course is public', async () => {
  const { chapterRepository, courseRepository } = createTestRepositories({
    courses: [testCourse({ isPublic: true }), testCourse({ id: 'other' })],
    chapters: [
      testChapter({ position: 4 }),
      testChapter({ id: 'x', courseId: 'other', position: 9 }),
    ],
  })
  const add = new AddChapterUseCase(
    chapterRepository,
    courseRepository,
    () => 42,
    () => 'new',
  )
  expect(await add.execute(U, 'course-1', '   ')).toBeNull()
  expect(await add.execute(U, 'course-1', ' Transistors ')).toMatchObject({
    id: 'new',
    title: 'Transistors',
    position: 5,
    createdAt: 42,
    isPublic: true,
    isShared: true,
  })
  expect(await add.execute(U, 'other', 'Premier')).toMatchObject({ position: 10, isShared: false })
})

test('a new chapter keeps the teachers of its course, in their order', async () => {
  const { chapterRepository, courseRepository } = createTestRepositories({
    courses: [
      testCourse({
        teachers: [
          { id: 'a', name: 'Mme Curie' },
          { id: 'b', name: 'M. Ohm' },
        ],
      }),
    ],
  })
  const add = new AddChapterUseCase(chapterRepository, courseRepository)
  expect(await add.execute(U, 'course-1', 'Transistors', '', ['b', 'gone', 'a'])).toMatchObject({
    teacherIds: ['a', 'b'],
  })
  expect(await add.execute(U, 'course-1', 'Diodes')).toMatchObject({ teacherIds: [] })
})

test('reordering gives positions from 1 and sorts the course by number', async () => {
  const { chapterRepository, courseRepository } = createTestRepositories({
    courses: [testCourse()],
    chapters,
  })
  await new ReorderChaptersUseCase(chapterRepository, courseRepository).execute(U, 'course-1', [
    'e',
    'a',
    'b',
  ])
  const positions = (await chapterRepository.getChapters(U)).map((it) => [it.id, it.position])
  expect(positions).toEqual([
    ['b', 3],
    ['a', 2],
    ['e', 1],
  ])
  expect((await courseRepository.getCourses(U))[0]?.chapterSortOrder).toBe('NUMBER')
})

test('a chapter keeps each teacher once', async () => {
  const { chapterRepository } = createTestRepositories({ chapters: [testChapter()] })
  await new SetChapterTeachersUseCase(chapterRepository).execute(U, 'chapter-1', ['t1', 't1', 't2'])
  expect((await chapterRepository.getChapters(U))[0]?.teacherIds).toEqual(['t1', 't2'])
})

test('deleting a chapter deletes its definitions and leaves the deadlines', async () => {
  const repositories = createTestRepositories({
    chapters: [testChapter(), testChapter({ id: 'kept' })],
    definitions: [testDefinitionText(), testDefinitionText({ id: 'kept-def', chapterId: 'kept' })],
    deadlines: [testDeadline({ chapterIds: ['chapter-1', 'kept'] })],
    library: [testLibraryEntry({ id: 'CHAPTER-chapter-1', type: 'CHAPTER', itemId: 'chapter-1' })],
  })
  await new DeleteChaptersUseCase(repositories).execute(U, new Set(['chapter-1']))
  expect((await repositories.chapterRepository.getChapters(U)).map((it) => it.id)).toEqual(['kept'])
  expect((await repositories.definitionRepository.getDefinitions(U)).map((it) => it.id)).toEqual([
    'kept-def',
  ])
  expect((await repositories.deadlineRepository.getDeadlines(U))[0]?.chapterIds).toEqual(['kept'])
  expect(await repositories.stores.library.getAll(U)).toEqual([])
})

test('upcoming deadlines of a course, the closest first', () => {
  const deadlines = upcomingDeadlines(
    [
      testDeadline({ id: 'late', date: '2027-03-01' }),
      testDeadline({ id: 'past', date: '2026-01-01' }),
      testDeadline({ id: 'soon', date: '2027-01-01' }),
      testDeadline({ id: 'other', courseId: 'x', date: '2027-01-01' }),
    ],
    'course-1',
    '2026-12-09',
  )
  expect(deadlines.map((it) => it.id)).toEqual(['soon', 'late'])
})

test('chapters are grouped by teacher, in the order of the course, without a teacher last', () => {
  const teachers = [
    { id: 'curie', name: 'Mme Curie' },
    { id: 'ohm', name: 'M. Ohm' },
    { id: 'volta', name: 'M. Volta' },
  ]
  const items = [
    testChapter({ id: 'both', teacherIds: ['ohm', 'curie'] }),
    testChapter({ id: 'none', teacherIds: [] }),
    testChapter({ id: 'ohm', teacherIds: ['ohm'] }),
    testChapter({ id: 'gone', teacherIds: ['left'] }),
  ]
  const groups = groupByTeacher(items, teachers, (it) => it.teacherIds)

  expect(groups?.map((it) => [it.name, it.items.map((chapter) => chapter.id)])).toEqual([
    ['Mme Curie', ['both']],
    ['M. Ohm', ['both', 'ohm']],
    ['Sans prof', ['none', 'gone']],
  ])
  expect(groupByTeacher(items.slice(1, 2), teachers, (it) => it.teacherIds)).toBeNull()
  expect(groupByTeacher([], teachers, (it: { teacherIds: string[] }) => it.teacherIds)).toBeNull()
})
