import { addDays, fullDateLabel } from '../../../core/utils/dates'
import { addMonths, calendarMonths, monthGrid, monthTitle } from '../../../core/utils/monthGrid'
import { testChapter, testCourse, testDeadline } from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import {
  AddDeadlineUseCase,
  deadlineDetails,
  deadlinesOfCourse,
  DeleteDeadlineUseCase,
  detailsByDate,
  normalizeReminderDays,
  UpdateDeadlineUseCase,
} from './usecases/DeadlineUseCases'

const form = {
  title: '  Partiel  ',
  date: '2027-01-12',
  chapterIds: ['a', 'a', 'b'],
  reminderDays: [1, 7, 7, 0, -2],
}

test('reminders keep positive days, without duplicates, the most distant first', () => {
  expect(normalizeReminderDays([1, 7, 7, 0, -2, 3])).toEqual([7, 3, 1])
})

test('a new deadline is cleaned before being saved', async () => {
  const { deadlineRepository } = createTestRepositories({})
  const add = new AddDeadlineUseCase(deadlineRepository, () => 'd1')
  expect(await add.execute(U, 'course-1', { ...form, title: '   ' })).toBeNull()
  await add.execute(U, 'course-1', form)
  expect(await deadlineRepository.getDeadlines(U)).toEqual([
    {
      id: 'd1',
      courseId: 'course-1',
      title: 'Partiel',
      date: '2027-01-12',
      chapterIds: ['a', 'b'],
      reminderDays: [7, 1],
    },
  ])
})

test('a deadline is updated in place, then deleted', async () => {
  const { deadlineRepository } = createTestRepositories({
    deadlines: [testDeadline(), testDeadline({ id: 'other' })],
  })
  const update = new UpdateDeadlineUseCase(deadlineRepository)
  expect(await update.execute(U, 'missing', form)).toBe(false)
  expect(
    await update.execute(U, 'deadline-1', { ...form, title: 'Oral', date: '2027-02-01' }),
  ).toBe(true)
  const [first] = await deadlineRepository.getDeadlines(U)
  expect(first).toMatchObject({
    id: 'deadline-1',
    courseId: 'course-1',
    title: 'Oral',
    date: '2027-02-01',
  })

  await new DeleteDeadlineUseCase(deadlineRepository).execute(U, 'deadline-1')
  expect((await deadlineRepository.getDeadlines(U)).map((it) => it.id)).toEqual(['other'])
})

test('deadlines of a course go from the earliest, past ones included', () => {
  const deadlines = [
    testDeadline({ id: 'late', date: '2027-03-01' }),
    testDeadline({ id: 'past', date: '2026-01-01' }),
    testDeadline({ id: 'other', courseId: 'x' }),
  ]
  expect(deadlinesOfCourse(deadlines, 'course-1').map((it) => it.id)).toEqual(['past', 'late'])
})

test('details join the course and the chapters, and leave out orphans', () => {
  const details = deadlineDetails(
    [
      testDeadline({ id: 'b', date: '2027-01-12', chapterIds: ['chapter-1', 'gone'] }),
      testDeadline({ id: 'a', date: '2027-01-12', title: 'Oral' }),
      testDeadline({ id: 'orphan', courseId: 'gone' }),
    ],
    [testCourse()],
    [testChapter()],
  )
  expect(details.map((it) => it.deadline.id)).toEqual(['a', 'b'])
  expect(details[1]?.chapters.map((it) => it.id)).toEqual(['chapter-1'])
  expect([...detailsByDate(details).keys()]).toEqual(['2027-01-12'])
})

test('the month grid starts on Monday and cuts into whole weeks', () => {
  // December 2026 starts on a Tuesday and ends on a Thursday
  const grid = monthGrid('2026-12')
  expect(grid.slice(0, 2)).toEqual([null, '2026-12-01'])
  expect(grid).toHaveLength(35)
  expect(grid.at(-4)).toBe('2026-12-31')
  expect(monthGrid('2027-02')).toHaveLength(28)
})

test('calendar months widen to every deadline', () => {
  expect(addMonths('2026-12', 1)).toBe('2027-01')
  expect(addMonths('2026-01', -1)).toBe('2025-12')
  const months = calendarMonths('2026-12', ['2030-05'], 1, 1)
  expect(months[0]).toBe('2026-11')
  expect(months.at(-1)).toBe('2030-05')
  expect(monthTitle('2027-01')).toBe('Janvier 2027')
  expect(addDays('2026-12-28', 7)).toBe('2027-01-04')
  expect(fullDateLabel('2027-01-12')).toBe('mardi 12 janvier 2027')
})
