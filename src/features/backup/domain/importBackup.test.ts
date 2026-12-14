import { testChapter, testCourse, testDefinitionText } from '../../../test/builders'
import type { FakeImageRepository } from '../../../test/FakeImageRepository'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import { MAX_UPLOADS_PER_USER, type ElementImage } from '../../image/domain/entities/ElementImage'
import { storedImage, testBackup } from '../data/backupTestData'
import type { AccountBackup } from './entities/AccountBackup'
import { ImportBackupUseCase } from './usecases/ImportBackupUseCase'

// The cases of BackupUseCasesTest.kt
function target(data: Parameters<typeof createTestRepositories>[0] = {}) {
  const repositories = createTestRepositories(data)
  let next = 0
  const importer = new ImportBackupUseCase(
    {
      years: repositories.yearRepository,
      courses: repositories.courseRepository,
      chapters: repositories.chapterRepository,
      definitions: repositories.definitionRepository,
      flashcards: repositories.flashcardRepository,
      deadlines: repositories.deadlineRepository,
      images: repositories.imageRepository,
    },
    () => `new-${(next += 1)}`,
    () => 999,
  )
  return { ...repositories, importer, images: repositories.imageRepository as FakeImageRepository }
}

test('an import adds everything next to the existing data, with new ids and the progress', async () => {
  const account = target({ courses: [testCourse({ id: 'existing', name: 'Déjà là' })] })
  const summary = await account.importer.execute(U, testBackup)

  expect(summary).toEqual({
    years: 1,
    courses: 3,
    chapters: 3,
    definitions: 1,
    flashcards: 1,
    deadlines: 1,
    uploadedImages: 0,
    linkedImages: 2,
  })
  const courses = await account.courseRepository.getCourses(U)
  expect(courses.map((it) => it.id)).toContain('existing')
  const [year] = await account.yearRepository.getYears(U)
  expect(year?.id).not.toBe('y1')
  const maths = courses.find((it) => it.name === 'Maths' && it.teachers.length > 0)
  expect(maths).toEqual(
    expect.objectContaining({ yearId: year?.id, period: 2, isPublic: false, sourceId: '' }),
  )
  expect(maths?.teachers).toEqual([{ id: 't1', name: 'Mme Martin' }])
  // A course without a year stays without a year
  expect(courses.find((it) => it.name === 'Histoire / Géo')).toEqual(
    expect.objectContaining({ yearId: '', period: 0 }),
  )

  const chapters = await account.chapterRepository.getChapters(U)
  const limits = chapters.find((it) => it.title === 'Limites')
  expect(limits).toEqual(expect.objectContaining({ courseId: maths?.id, teacherIds: ['t1'] }))
  // Their own choice is kept, but nothing is in the library
  const war = chapters.find((it) => it.title === '1914')
  expect(war).toEqual(expect.objectContaining({ isPublic: false, isShared: false }))

  const [definition] = await account.definitionRepository.getDefinitions(U)
  expect(definition).toEqual(
    expect.objectContaining({
      chapterId: limits?.id,
      level: 'LEVEL_3_FEW_BLANKS',
      practiceDates: [10, 20],
    }),
  )
  const [flashcard] = await account.flashcardRepository.getFlashcards(U)
  expect(flashcard?.chapterId).toBe(war?.id)
  expect(flashcard?.reviews).toEqual([{ result: 'RIGHT', reviewedAt: 30 }])

  const [deadline] = await account.deadlineRepository.getDeadlines(U)
  expect(deadline).toEqual(
    expect.objectContaining({ courseId: maths?.id, chapterIds: [limits?.id], reminderDays: [3] }),
  )
})

test('a stored image is sent again from the ZIP', async () => {
  const account = target()
  const backup = { ...testBackup, imageFiles: new Map([[storedImage.url, new Blob(['jpeg'])]]) }
  const summary = await account.importer.execute(U, backup)
  // The same image in a definition and a flashcard is sent twice, like the app
  expect(summary.uploadedImages).toBe(2)
  expect(summary.linkedImages).toBe(0)
  const [definition] = await account.definitionRepository.getDefinitions(U)
  expect(definition?.images.map((it) => it.origin)).toEqual(['UPLOAD', 'LINK'])
  expect(account.images.files.size).toBe(2)
})

test('a stored image becomes a link without its file', async () => {
  const account = target()
  await account.importer.execute(U, testBackup)
  const [flashcard] = await account.flashcardRepository.getFlashcards(U)
  expect(flashcard?.images).toEqual([{ url: storedImage.url, origin: 'LINK', storagePath: '' }])
})

test('a failed upload becomes a link', async () => {
  const account = target()
  account.images.failUploads = true
  const backup = { ...testBackup, imageFiles: new Map([[storedImage.url, new Blob(['jpeg'])]]) }
  const summary = await account.importer.execute(U, backup)
  expect(summary.linkedImages).toBe(2)
  expect(account.images.files.size).toBe(0)
})

test('the images over the limit stay links', async () => {
  const uploaded = (name: string): ElementImage => ({
    url: `https://storage/${name}.jpg`,
    origin: 'UPLOAD',
    storagePath: name,
  })
  // The account already uses all its uploads but one
  const account = target({
    chapters: [testChapter()],
    definitions: Array.from({ length: MAX_UPLOADS_PER_USER - 1 }, (_, index) =>
      testDefinitionText({ id: `d${index}`, images: [uploaded(String(index))] }),
    ),
  })
  const images = [1, 2, 3].map((it) => uploaded(`new${it}`))
  const backup: AccountBackup = {
    ...testBackup,
    years: [],
    courses: [testCourse({ id: 'c', yearId: '', period: 0 })],
    chapters: [testChapter({ id: 'ch', courseId: 'c' })],
    definitions: [{ ...testBackup.definitions[0]!, chapterId: 'ch', images }],
    flashcards: [],
    deadlines: [],
    imageFiles: new Map(images.map((it) => [it.url, new Blob([it.storagePath])])),
  }
  const summary = await account.importer.execute(U, backup)
  expect(summary.uploadedImages).toBe(1)
  expect(summary.linkedImages).toBe(2)
})

test('the elements of a missing parent are skipped', async () => {
  const account = target()
  const orphans = {
    ...testBackup,
    years: [],
    courses: testBackup.courses.filter((it) => it.name === 'Histoire / Géo'),
  }
  const summary = await account.importer.execute(U, orphans)
  expect(summary).toEqual(
    expect.objectContaining({
      courses: 1,
      chapters: 1,
      definitions: 0,
      flashcards: 1,
      deadlines: 0,
    }),
  )
})
