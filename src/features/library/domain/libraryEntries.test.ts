import {
  testChapter,
  testCourse,
  testDefinitionText,
  testFlashcardText,
  testYear,
} from '../../../test/builders'
import type { Definition } from '../../definition/domain/entities/Definition'
import type { Flashcard } from '../../flashcard/domain/entities/Flashcard'
import { buildLibraryEntries } from './usecases/buildLibraryEntries'
import { libraryKeywords, searchTokens } from './usecases/libraryKeywords'

const profile = { username: 'Marie', school: 'ISEN', promo: '2026' }
const definition = (overrides: Partial<Definition> = {}): Definition => ({
  ...testDefinitionText(),
  level: 'NOT_STARTED',
  practiceDates: [],
  ...overrides,
})
const flashcard = (overrides: Partial<Flashcard> = {}): Flashcard => ({
  ...testFlashcardText(),
  reviews: [],
  ...overrides,
})

test('search words lose case and accents, keywords add every beginning', () => {
  expect(searchTokens('Écologie, l’œil & a')).toEqual(['ecologie', 'œil'])
  expect(libraryKeywords(['Mitose', 'mi'])).toEqual(['mi', 'mit', 'mito', 'mitos', 'mitose'])
  expect(searchTokens('a'.repeat(30))).toEqual(['a'.repeat(20)])
})

test('only what is really shared gets an entry, with the place of its course', () => {
  const course = testCourse({
    isPublic: true,
    teachers: [
      { id: 't1', name: 'M. Durand' },
      { id: 't2', name: 'Mme Petit' },
    ],
  })
  const entries = buildLibraryEntries(
    [course, testCourse({ id: 'private', name: 'Secret' })],
    [
      testChapter({ isShared: true, teacherIds: ['t2'] }),
      testChapter({ id: 'kept', isShared: false }),
    ],
    [definition({ isShared: true, content: 'x'.repeat(300) }), definition({ id: 'd2' })],
    [flashcard({ isShared: true }), flashcard({ id: 'orphan', chapterId: 'gone', isShared: true })],
    [testYear()],
    profile,
  )
  expect(entries.map((it) => it.id)).toEqual([
    'course-course-1',
    'chapter-chapter-1',
    'definition-definition-1',
    'flashcard-flashcard-1',
  ])
  const [courseEntry, chapterEntry, definitionEntry, flashcardEntry] = entries
  expect(courseEntry).toMatchObject({
    title: 'Électronique',
    teachers: ['M. Durand', 'Mme Petit'],
    author: 'Marie',
    level: 'FIRST',
    naming: 'DEGREE',
    periodType: 'SEMESTER',
    period: 1,
  })
  expect(courseEntry?.keywords).toContain('elec')
  expect(courseEntry?.keywords).toContain('dur')
  expect(chapterEntry).toMatchObject({ courseName: 'Électronique', teachers: ['Mme Petit'] })
  expect(definitionEntry?.detail).toHaveLength(280)
  expect(definitionEntry?.chapterTitle).toBe('Diodes')
  expect(flashcardEntry).toMatchObject({ title: 'Unité de la tension ?', detail: 'Le volt' })
})

test('a course without year is shared without a place', () => {
  const [entry] = buildLibraryEntries(
    [testCourse({ isPublic: true, yearId: '' })],
    [],
    [],
    [],
    [testYear()],
    profile,
  )
  expect(entry).toMatchObject({ level: null, naming: 'DEGREE', periodType: null, period: 0 })
})
