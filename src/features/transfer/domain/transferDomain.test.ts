import {
  testChapter,
  testCourse,
  testDefinitionText,
  testFlashcardText,
  testProgress,
} from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import type { ExistingTerm, TermEntry } from './entities/TermList'
import { planTermImport, termDuplicates } from './usecases/planTermImport'
import { BuildTermExportUseCase, ImportTermsUseCase } from './usecases/TransferUseCases'

// Same cases as PlanTermImportUseCaseTest.kt
describe('planTermImport', () => {
  const existing: ExistingTerm[] = [
    { id: '1', term: 'Mitose', content: 'ancienne' },
    { id: '2', term: 'Méiose', content: 'même' },
  ]
  const entries: TermEntry[] = [
    { term: ' mitose ', content: 'nouvelle' },
    { term: 'ADN', content: 'molécule' },
    { term: 'adn', content: 'acide' },
    { term: 'Méiose', content: 'même' },
  ]

  test('duplicates are found in the chapter and earlier in the list', () => {
    expect(termDuplicates(entries, existing)).toEqual(new Set([0, 2, 3]))
  })

  test('skip leaves the duplicates out', () => {
    expect(planTermImport(entries, existing, 'SKIP')).toEqual({
      additions: [{ term: 'ADN', content: 'molécule' }],
      replacements: [],
      ignored: 3,
    })
  })

  test('replace updates the chapter and keeps the last definition of the list', () => {
    expect(planTermImport(entries, existing, 'REPLACE')).toEqual({
      additions: [{ term: 'adn', content: 'acide' }],
      replacements: [{ id: '1', term: 'Mitose', content: 'nouvelle' }],
      ignored: 2,
    })
  })

  test('keep both adds everything', () => {
    expect(planTermImport(entries, existing, 'KEEP_BOTH')).toEqual({
      additions: entries,
      replacements: [],
      ignored: 0,
    })
  })
})

// Same cases as TransferUseCasesTest.kt
describe('import and export', () => {
  test('an import adds in order and replaces the text only', async () => {
    const { definitionRepository, flashcardRepository, chapterRepository } = createTestRepositories(
      {
        chapters: [testChapter({ id: 'c' })],
        definitions: [testDefinitionText({ id: 'old', chapterId: 'c', term: 'Mitose' })],
        progress: [testProgress({ definitionId: 'old', level: 'LEVEL_4' })],
      },
    )
    let id = 0
    const importTerms = new ImportTermsUseCase(
      definitionRepository,
      flashcardRepository,
      chapterRepository,
      () => `new-${++id}`,
    )

    const result = await importTerms.execute(U, 'c', 'DEFINITIONS', {
      additions: [
        { term: 'ADN', content: 'molécule' },
        { term: 'ARN', content: 'copie' },
      ],
      replacements: [{ id: 'old', term: 'Mitose', content: 'nouvelle' }],
      ignored: 0,
    })

    expect(result).toEqual({ added: 2, replaced: 1 })
    const list = await definitionRepository.getDefinitions(U)
    expect(list.map((it) => it.term)).toEqual(['Mitose', 'ADN', 'ARN'])
    expect(list[0]).toMatchObject({ content: 'nouvelle', level: 'LEVEL_4' })
    // Created like by hand: public, without progress, dated in the order of the list
    expect(list[1]).toMatchObject({ isPublic: true, isShared: false, level: 'NOT_STARTED' })
    expect(list[1]!.createdAt).toBeLessThan(list[2]!.createdAt)
  })

  test('an import can fill the flashcards of a shared chapter', async () => {
    const { definitionRepository, flashcardRepository, chapterRepository } = createTestRepositories(
      { chapters: [testChapter({ id: 'c', isShared: true })] },
    )
    const importTerms = new ImportTermsUseCase(
      definitionRepository,
      flashcardRepository,
      chapterRepository,
    )

    await importTerms.execute(U, 'c', 'FLASHCARDS', {
      additions: [{ term: 'Q ?', content: 'R' }],
      replacements: [],
      ignored: 0,
    })

    const cards = await flashcardRepository.getFlashcards(U)
    expect(cards.map((it) => [it.question, it.answer, it.isShared])).toEqual([['Q ?', 'R', true]])
    expect(await definitionRepository.getDefinitions(U)).toEqual([])
  })

  test('a chapter exports its definitions in one file', async () => {
    const repositories = createTestRepositories({
      chapters: [testChapter({ id: 'c', title: 'Cellule' })],
      definitions: [testDefinitionText({ chapterId: 'c', term: 'Mitose', content: 'division' })],
    })
    const exportTerms = new BuildTermExportUseCase(
      repositories.courseRepository,
      repositories.chapterRepository,
      repositories.definitionRepository,
      repositories.flashcardRepository,
    )

    expect(await exportTerms.chapter(U, 'c', 'DEFINITIONS', 'TEXT')).toEqual({
      name: 'Cellule - définitions',
      extension: 'txt',
      content: 'Mitose\tdivision\n',
    })
    expect(await exportTerms.chapter(U, 'c', 'FLASHCARDS', 'TEXT')).toBeNull()
  })

  test('a course exports one numbered file per chapter with something to export', async () => {
    const repositories = createTestRepositories({
      courses: [testCourse({ id: 'course', name: 'Biologie' })],
      chapters: [
        testChapter({ id: 'second', courseId: 'course', title: 'Division', position: 2 }),
        testChapter({ id: 'empty', courseId: 'course', title: 'Vide', position: 3 }),
        testChapter({ id: 'first', courseId: 'course', title: 'Cellule', position: 1 }),
        testChapter({ id: 'other', courseId: 'other', title: 'Ailleurs', position: 0 }),
      ],
      flashcards: [
        testFlashcardText({
          id: 'f1',
          chapterId: 'first',
          question: 'Organite ?',
          answer: 'Mitochondrie',
        }),
        testFlashcardText({ id: 'f2', chapterId: 'second', question: 'Combien ?', answer: 'Deux' }),
        testFlashcardText({ id: 'f3', chapterId: 'other' }),
      ],
    })
    const exportTerms = new BuildTermExportUseCase(
      repositories.courseRepository,
      repositories.chapterRepository,
      repositories.definitionRepository,
      repositories.flashcardRepository,
    )

    const result = await exportTerms.course(U, 'course', 'FLASHCARDS', 'CSV')

    expect(result?.name).toBe('Biologie - flashcards')
    expect(result?.files.map((it) => it.name)).toEqual(['01 - Cellule', '02 - Division'])
    expect(result?.files[0]?.content).toBe('Organite ?;Mitochondrie\r\n')
    expect(await exportTerms.course(U, 'course', 'DEFINITIONS', 'CSV')).toBeNull()
  })
})
