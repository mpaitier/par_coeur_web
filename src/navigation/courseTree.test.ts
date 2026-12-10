import { testChapter, testCourse, testYear } from '../test/builders'
import { buildCourseTree, courseOfPath } from './courseTree'

test('the tree lists every period of a year, numbers the chapters and finds their course', () => {
  const tree = buildCourseTree(
    [testYear({ periodType: 'TRIMESTER' })],
    [
      testCourse({ numberedChapters: true, chapterSortOrder: 'NUMBER', period: 2 }),
      testCourse({ id: 'lost', yearId: 'deleted-year' }),
      testCourse({ id: 'free', name: 'Optique', yearId: '' }),
    ],
    [
      testChapter({ title: 'Transistors', position: 3 }),
      testChapter({ id: 'chapter-2', title: 'Diodes', position: 1 }),
    ],
  )
  const year = tree.years[0]!
  expect(year.periods.map((it) => `${it.label}:${it.courses.length}`)).toEqual([
    'T1:0',
    'T2:1',
    'T3:0',
  ])
  expect(year.periods[1]!.courses[0]!.chapters.map((it) => it.title)).toEqual([
    '1. Diodes',
    '2. Transistors',
  ])
  expect(tree.unplaced.map((it) => it.id)).toEqual(['free'])

  expect(courseOfPath(tree, '/chapters/chapter-2')).toBe('course-1')
  expect(courseOfPath(tree, '/courses/free/deadlines')).toBe('free')
  expect(courseOfPath(tree, '/calendar')).toBeNull()
})
