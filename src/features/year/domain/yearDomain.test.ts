import { InMemoryListStore } from '../../../core/storage/InMemoryListStore'
import { testCourse, testYear } from '../../../test/builders'
import { CourseRepositoryImpl } from '../../course/data/repositories/CourseRepositoryImpl'
import type { Course } from '../../course/domain/entities/Course'
import { DeleteCoursesUseCase } from '../../course/domain/usecases/DeleteCoursesUseCase'
import { createTestRepositories, TEST_USER_ID } from '../../../test/renderApp'
import { YearRepositoryImpl } from '../data/repositories/YearRepositoryImpl'
import { convertPeriod, periodsOf, seasonOf } from './entities/PeriodType'
import type { StudyYear } from './entities/StudyYear'
import { AddYearUseCase, DeleteYearUseCase, UpdateYearUseCase } from './usecases/YearUseCases'

const U = 'u'

function setup(years: StudyYear[], courses: Course[] = []) {
  const yearStore = new InMemoryListStore({ [U]: years })
  const courseStore = new InMemoryListStore({ [U]: courses })
  return {
    yearStore,
    courseStore,
    years: new YearRepositoryImpl(yearStore),
    courses: new CourseRepositoryImpl(courseStore),
  }
}

describe('PeriodType', () => {
  test('periods and seasons', () => {
    expect(periodsOf('SEMESTER')).toEqual([1, 2])
    expect(periodsOf('TRIMESTER')).toEqual([1, 2, 3])
    expect(seasonOf('TRIMESTER', 2)).toBe('WINTER')
    // Out of range: the nearest period
    expect(seasonOf('SEMESTER', 0)).toBe('AUTUMN')
  })

  test.each([
    ['SEMESTER', 1, 'TRIMESTER', 1],
    ['SEMESTER', 2, 'TRIMESTER', 3],
    ['TRIMESTER', 1, 'SEMESTER', 1],
    ['TRIMESTER', 2, 'SEMESTER', 2],
    ['TRIMESTER', 3, 'SEMESTER', 2],
  ] as const)('%s %i becomes %s %i', (from, period, to, expected) => {
    expect(convertPeriod(from, period, to)).toBe(expected)
  })
})

test('years are sorted by level, then by creation', async () => {
  const { years } = setup([
    testYear({ id: 'm1', level: 'FOURTH', createdAt: 1 }),
    testYear({ id: 'l1-again', level: 'FIRST', createdAt: 5 }),
    testYear({ id: 'l1', level: 'FIRST', createdAt: 2 }),
  ])
  expect((await years.getYears(U)).map((year) => year.id)).toEqual(['l1', 'l1-again', 'm1'])
})

test('AddYearUseCase gives an id and the creation time', async () => {
  const { years } = setup([])
  const year = await new AddYearUseCase(
    years,
    () => 42,
    () => 'new-id',
  ).execute(U, {
    level: 'THIRD',
    naming: 'YEAR',
    color: 1,
    periodType: 'TRIMESTER',
  })
  expect(year).toEqual({
    id: 'new-id',
    level: 'THIRD',
    naming: 'YEAR',
    color: 1,
    periodType: 'TRIMESTER',
    createdAt: 42,
  })
  expect(await years.getYears(U)).toEqual([year])
})

describe('UpdateYearUseCase', () => {
  test('switching to trimesters moves the courses to the same season', async () => {
    const { years, courses } = setup(
      [testYear()],
      [
        testCourse({ id: 'autumn', period: 1 }),
        testCourse({ id: 'spring', period: 2 }),
        testCourse({ id: 'other-year', yearId: 'year-2', period: 2 }),
      ],
    )
    await new UpdateYearUseCase(years, courses).execute(U, 'year-1', {
      ...testYear(),
      periodType: 'TRIMESTER',
    })
    const periods = (await courses.getCourses(U)).map((course) => [course.id, course.period])
    expect(periods).toEqual([
      ['autumn', 1],
      ['spring', 3],
      ['other-year', 2],
    ])
    expect((await years.getYears(U))[0]?.periodType).toBe('TRIMESTER')
  })

  test('a color change moves no course', async () => {
    const { years, courses, courseStore } = setup([testYear()], [testCourse({ period: 2 })])
    const update = vi.spyOn(courseStore, 'update')
    await new UpdateYearUseCase(years, courses).execute(U, 'year-1', { ...testYear(), color: 5 })
    expect(update).not.toHaveBeenCalled()
  })
})

describe('DeleteYearUseCase', () => {
  test('deletes the year with its courses and forgets it as last place', async () => {
    const repositories = createTestRepositories({
      years: [testYear(), testYear({ id: 'year-2' })],
      courses: [testCourse(), testCourse({ id: 'kept', yearId: 'year-2' })],
    })
    const lastPlace = repositories.lastPlaceRepository
    lastPlace.set({ yearId: 'year-1', period: 2 })
    await new DeleteYearUseCase(
      repositories.yearRepository,
      repositories.courseRepository,
      new DeleteCoursesUseCase(repositories),
      lastPlace,
    ).execute(TEST_USER_ID, 'year-1')
    expect((await repositories.yearRepository.getYears(TEST_USER_ID)).map((y) => y.id)).toEqual([
      'year-2',
    ])
    expect((await repositories.courseRepository.getCourses(TEST_USER_ID)).map((c) => c.id)).toEqual(
      ['kept'],
    )
    expect(lastPlace.get()).toBeNull()
  })
})
