import { countdownLabel, daysBetween, todayIso } from '../../../core/utils/dates'
import {
  testChapter,
  testCourse,
  testDeadline,
  testDefinitionText,
  testProgress,
  testYear,
  testLibraryEntry,
} from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import { nextDeadlines } from '../../deadline/domain/usecases/NextDeadlines'
import { coursesProgress } from './usecases/CourseProgress'
import {
  AddCourseUseCase,
  MoveCourseUseCase,
  TeacherUseCases,
  UpdateCourseUseCase,
} from './usecases/CourseUseCases'
import { DeleteCoursesUseCase } from './usecases/DeleteCoursesUseCase'

describe('DeleteCoursesUseCase', () => {
  test('deletes the course with everything below it, and nothing else', async () => {
    const repositories = createTestRepositories({
      courses: [testCourse(), testCourse({ id: 'other' })],
      chapters: [testChapter(), testChapter({ id: 'other-chapter', courseId: 'other' })],
      definitions: [
        testDefinitionText(),
        testDefinitionText({ id: 'other-definition', chapterId: 'other-chapter' }),
      ],
      progress: [testProgress(), testProgress({ definitionId: 'other-definition' })],
      flashcards: [
        {
          id: 'card',
          chapterId: 'chapter-1',
          question: 'Q',
          answer: 'R',
          isPublic: true,
          isShared: false,
          sourceId: '',
          createdAt: 0,
          images: [],
          hint: '',
          answerTemplate: '',
        },
      ],
      flashcardProgress: [{ flashcardId: 'card', reviews: [{ result: 'RIGHT', reviewedAt: 1 }] }],
      deadlines: [testDeadline(), testDeadline({ id: 'other-deadline', courseId: 'other' })],
      library: [
        testLibraryEntry({ id: 'COURSE-course-1', type: 'COURSE', itemId: 'course-1' }),
        testLibraryEntry({
          id: 'DEFINITION-definition-1',
          type: 'DEFINITION',
          itemId: 'definition-1',
        }),
        testLibraryEntry({ id: 'COURSE-other', type: 'COURSE', itemId: 'other' }),
      ],
    })
    await new DeleteCoursesUseCase(repositories).execute(U, new Set(['course-1']))

    const { stores } = repositories
    const ids = async <T>(
      store: { getAll: (u: string) => Promise<readonly T[]> },
      id: (t: T) => string,
    ) => (await store.getAll(U)).map(id)
    expect(await ids(stores.courses, (it) => it.id)).toEqual(['other'])
    expect(await ids(stores.chapters, (it) => it.id)).toEqual(['other-chapter'])
    expect(await ids(stores.definitions, (it) => it.id)).toEqual(['other-definition'])
    expect(await ids(stores.progress, (it) => it.definitionId)).toEqual(['other-definition'])
    expect(await ids(stores.flashcards, (it) => it.id)).toEqual([])
    expect(await ids(stores.flashcardProgress, (it) => it.flashcardId)).toEqual([])
    expect(await ids(stores.deadlines, (it) => it.id)).toEqual(['other-deadline'])
    expect(await ids(stores.library, (it) => it.id)).toEqual(['COURSE-other'])
  })
})

test('AddCourseUseCase trims the name and refuses a blank one', async () => {
  const { courseRepository } = createTestRepositories()
  const add = new AddCourseUseCase(courseRepository, () => 'new')
  const place = { yearId: 'year-1', period: 2 }
  expect(await add.execute(U, { name: '  ', color: 1, numberedChapters: false }, place)).toBeNull()
  const course = await add.execute(U, { name: ' Chimie ', color: 1, numberedChapters: true }, place)
  expect(course).toMatchObject({
    id: 'new',
    name: 'Chimie',
    numberedChapters: true,
    isPublic: false,
    yearId: 'year-1',
    period: 2,
  })
  expect(await courseRepository.getCourses(U)).toHaveLength(1)
})

test('turning numbering off leaves the sort by number', async () => {
  const { courseRepository } = createTestRepositories({
    courses: [testCourse({ numberedChapters: true, chapterSortOrder: 'NUMBER' })],
  })
  await new UpdateCourseUseCase(courseRepository).execute(U, 'course-1', {
    name: 'Électronique 2',
    color: 5,
    numberedChapters: false,
  })
  expect((await courseRepository.getCourses(U))[0]).toMatchObject({
    name: 'Électronique 2',
    color: 5,
    numberedChapters: false,
    chapterSortOrder: 'CREATION',
  })
})

test('a course is not moved to a period its year does not have', async () => {
  const { courseRepository } = createTestRepositories({ courses: [testCourse()] })
  const move = new MoveCourseUseCase(courseRepository)
  const years = [testYear(), testYear({ id: 'year-2', periodType: 'TRIMESTER' })]
  await move.execute(U, 'course-1', { yearId: 'year-1', period: 3 }, years)
  expect((await courseRepository.getCourses(U))[0]?.period).toBe(1)
  await move.execute(U, 'course-1', { yearId: 'year-2', period: 3 }, years)
  expect((await courseRepository.getCourses(U))[0]).toMatchObject({ yearId: 'year-2', period: 3 })
})

describe('TeacherUseCases', () => {
  test('no blank name nor the same name twice', async () => {
    const { courseRepository, chapterRepository } = createTestRepositories({
      courses: [testCourse()],
    })
    let next = 0
    const teachers = new TeacherUseCases(courseRepository, chapterRepository, () => `t${++next}`)
    await teachers.add(U, 'course-1', ' Mme Curie ')
    await teachers.add(U, 'course-1', 'mme curie')
    await teachers.add(U, 'course-1', '  ')
    expect((await courseRepository.getCourses(U))[0]?.teachers).toEqual([
      { id: 't1', name: 'Mme Curie' },
    ])
  })

  test('removing a teacher takes it out of its chapters', async () => {
    const { courseRepository, chapterRepository } = createTestRepositories({
      courses: [
        testCourse({
          teachers: [
            { id: 't1', name: 'A' },
            { id: 't2', name: 'B' },
          ],
        }),
      ],
      chapters: [testChapter({ teacherIds: ['t1', 't2'] })],
    })
    const teachers = new TeacherUseCases(courseRepository, chapterRepository)
    await teachers.rename(U, 'course-1', 't2', 'Bernard')
    await teachers.remove(U, 'course-1', 't1')
    expect((await courseRepository.getCourses(U))[0]?.teachers).toEqual([
      { id: 't2', name: 'Bernard' },
    ])
    expect((await chapterRepository.getChapters(U))[0]?.teacherIds).toEqual(['t2'])
  })
})

test('progress counts the learned definitions of each course', () => {
  const progress = coursesProgress(
    [testChapter(), testChapter({ id: 'c2', courseId: 'course-2' })],
    [
      { ...testDefinitionText(), level: 'LEVEL_4', practiceDates: [] },
      { ...testDefinitionText({ id: 'd2' }), level: 'LEVEL_3_MANY_BLANKS', practiceDates: [] },
      {
        ...testDefinitionText({ id: 'orphan', chapterId: 'gone' }),
        level: 'LEVEL_4',
        practiceDates: [],
      },
    ],
  )
  expect(progress.get('course-1')).toEqual({ learned: 1, total: 2 })
  expect(progress.has('course-2')).toBe(false)
})

test('the next deadline of each course ignores past ones', () => {
  const next = nextDeadlines(
    [
      testDeadline({ id: 'past', date: '2026-12-01' }),
      testDeadline({ id: 'later', date: '2027-02-01' }),
      testDeadline({ id: 'sooner', date: '2027-01-05' }),
    ],
    '2026-12-09',
  )
  expect(next.get('course-1')?.id).toBe('sooner')
})

describe('dates', () => {
  test('countdown labels', () => {
    expect(countdownLabel('2026-12-08', '2026-12-09')).toBe('Passée')
    expect(countdownLabel('2026-12-09', '2026-12-09')).toBe('Aujourd’hui')
    expect(countdownLabel('2026-12-10', '2026-12-09')).toBe('Demain')
    expect(countdownLabel('2027-01-12', '2026-12-09')).toBe('J-34')
  })

  test('days across a daylight saving change stay whole', () => {
    expect(daysBetween('2027-03-27', '2027-03-29')).toBe(2)
  })

  test('today is the local date', () => {
    expect(todayIso(new Date(2026, 11, 9, 23, 30))).toBe('2026-12-09')
  })
})
