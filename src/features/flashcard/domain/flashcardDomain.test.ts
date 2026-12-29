import {
  testChapter,
  testDefinitionText,
  testFlashcardProgress,
  testFlashcardText,
  testProgress,
} from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import {
  reviewStatsByChapter,
  reviewStatsByCourse,
} from '../../learning/domain/usecases/reviewStats'
import { flashcardProgressMapping } from '../data/models/FlashcardModels'
import {
  FLASHCARD_STATUSES,
  recentResults,
  statusOf,
  type Flashcard,
  type FlashcardResult,
} from './entities/Flashcard'
import { selectFlashcardSort, type FlashcardSortOrder } from './entities/FlashcardSort'
import {
  AddFlashcardUseCase,
  DeleteFlashcardUseCase,
  flashcardNeighbors,
  flashcardsOfChapter,
  isExactAnswer,
  PickFlashcardsUseCase,
  ReviewFlashcardUseCase,
  sortFlashcards,
  UpdateFlashcardUseCase,
} from './usecases/FlashcardUseCases'

const card = (overrides: Partial<Flashcard> = {}): Flashcard => ({
  ...testFlashcardText(),
  reviews: [],
  ...overrides,
})

test('status and history come from the last reviews', () => {
  expect(statusOf(card())).toBe('NEW')
  const reviewed = card({
    reviews: ['WRONG', 'ALMOST', 'RIGHT', 'WRONG', 'RIGHT'].map((result, index) => ({
      result: result as 'WRONG',
      reviewedAt: index,
    })),
  })
  expect(statusOf(reviewed)).toBe('RIGHT')
  expect(recentResults(reviewed)).toEqual(['ALMOST', 'RIGHT', 'WRONG', 'RIGHT'])
})

test('flashcards of a chapter are sorted by question', () => {
  const sorted = flashcardsOfChapter(
    [card({ id: '1', question: 'Volt ?' }), card({ id: '2', question: 'ampère ?' })],
    'chapter-1',
  )
  expect(sorted.map((it) => it.question)).toEqual(['ampère ?', 'Volt ?'])
})

const questions = (cards: Flashcard[], order: FlashcardSortOrder, ascending: boolean) =>
  sortFlashcards(cards, { order, ascending }).map((it) => it.question)

const reviewed = (question: string, ...results: FlashcardResult[]) =>
  card({ id: question, question, reviews: results.map((result, i) => ({ result, reviewedAt: i })) })

test('flashcards sorted by question, accents the French way', () => {
  const cards = [
    card({ question: 'Noyau' }),
    card({ question: 'écorce' }),
    card({ question: 'ADN' }),
  ]
  expect(questions(cards, 'QUESTION', true)).toEqual(['ADN', 'écorce', 'Noyau'])
  expect(questions(cards, 'QUESTION', false)).toEqual(['Noyau', 'écorce', 'ADN'])
})

test('flashcards sorted by question, Markdown signs ignored', () => {
  const cards = [
    card({ question: 'Noyau' }),
    card({ question: '**Mitose**' }),
    card({ question: '_ADN_' }),
  ]
  expect(questions(cards, 'QUESTION', true)).toEqual(['_ADN_', '**Mitose**', 'Noyau'])
})

test('by last result, right with the hint comes between almost and right', () => {
  const cards = [
    reviewed('Vraie', 'RIGHT'),
    reviewed('Indice', 'HINT'),
    reviewed('Presque', 'ALMOST'),
  ]
  expect(questions(cards, 'LAST_RESULT', true)).toEqual(['Presque', 'Indice', 'Vraie'])
})

test('flashcards sorted by creation, those without a date last and by question', () => {
  const cards = [
    card({ question: 'Zygote' }),
    card({ question: 'Ancienne' }),
    card({ question: 'Récente', createdAt: 300 }),
    card({ question: 'Moyenne', createdAt: 200 }),
  ]
  expect(questions(cards, 'CREATION', false)).toEqual(['Récente', 'Moyenne', 'Ancienne', 'Zygote'])
  expect(questions(cards, 'CREATION', true)).toEqual(['Ancienne', 'Zygote', 'Moyenne', 'Récente'])
})

test('flashcards sorted by last result, never reviewed ones stay last', () => {
  const cards = [
    card({ question: 'Nouvelle' }),
    reviewed('Vraie', 'WRONG', 'RIGHT'),
    reviewed('Fausse', 'RIGHT', 'WRONG'),
    reviewed('Presque', 'ALMOST'),
    reviewed('Aussi fausse', 'WRONG'),
  ]
  expect(questions(cards, 'LAST_RESULT', true)).toEqual([
    'Aussi fausse',
    'Fausse',
    'Presque',
    'Vraie',
    'Nouvelle',
  ])
  expect(questions(cards, 'LAST_RESULT', false)).toEqual([
    'Vraie',
    'Presque',
    'Aussi fausse',
    'Fausse',
    'Nouvelle',
  ])
})

test('the most recent first when picked, flipped when picked again', () => {
  const recent = selectFlashcardSort({ order: 'QUESTION', ascending: true }, 'CREATION')
  expect(recent).toEqual({ order: 'CREATION', ascending: false })
  expect(selectFlashcardSort(recent, 'CREATION')).toEqual({ order: 'CREATION', ascending: true })
  expect(selectFlashcardSort(recent, 'LAST_RESULT')).toEqual({
    order: 'LAST_RESULT',
    ascending: true,
  })
})

test('the neighbors of a flashcard follow the sort of its chapter', () => {
  const cards = [
    card({ id: 'n', question: 'Noyau', createdAt: 1 }),
    card({ id: 'a', question: 'ADN', createdAt: 3 }),
    card({ id: 'm', question: 'Mitose', createdAt: 2 }),
    card({ id: 'x', chapterId: 'other', question: 'Autre' }),
  ]
  expect(flashcardNeighbors(cards, 'm', { order: 'QUESTION', ascending: true })).toEqual({
    previousId: 'a',
    nextId: 'n',
    position: 2,
    total: 3,
  })
  expect(flashcardNeighbors(cards, 'a', { order: 'CREATION', ascending: false })).toEqual({
    previousId: null,
    nextId: 'm',
    position: 1,
    total: 3,
  })
  expect(flashcardNeighbors(cards, 'missing', { order: 'QUESTION', ascending: true })).toBeNull()
})

test('only the exact text is right on its own', () => {
  expect(isExactAnswer('Le volt', '  Le volt\n')).toBe(true)
  expect(isExactAnswer('Le volt', 'le volt')).toBe(false)
})

test('the markdown of an answer does not count, its text still must be exact', () => {
  expect(isExactAnswer('Le **volt**', 'Le volt')).toBe(true)
  expect(isExactAnswer('- ATP\n- ADP', 'ATP\nADP')).toBe(true)
  expect(isExactAnswer('**Volt**', 'volt')).toBe(false)
})

test('an unknown result is left out of the history', () => {
  expect(
    flashcardProgressMapping.read('f', {
      reviews: [
        { result: 'RIGHT', reviewedAt: 3 },
        { result: 'PERFECT', reviewedAt: 4 },
      ],
    })?.reviews,
  ).toEqual([{ result: 'RIGHT', reviewedAt: 3 }])
})

test('add, update, review and delete a flashcard', async () => {
  const repositories = createTestRepositories({ chapters: [testChapter({ isShared: true })] })
  const { flashcardRepository, chapterRepository, libraryEntryRepository, stores } = repositories
  const added = await new AddFlashcardUseCase(
    flashcardRepository,
    chapterRepository,
    () => 'f',
    () => 5,
  ).execute(U, 'chapter-1', ' Unité ? ', ' Le volt ')
  expect(added).toMatchObject({
    question: 'Unité ?',
    answer: 'Le volt',
    isShared: true,
    createdAt: 5,
  })
  expect((await stores.flashcards.getAll(U))[0]?.createdAt).toBe(5)
  expect(await stores.flashcardProgress.getAll(U)).toEqual([])

  expect(await new UpdateFlashcardUseCase(flashcardRepository).execute(U, 'f', 'Q', ' ')).toBe(
    false,
  )
  let now = 10
  const review = new ReviewFlashcardUseCase(flashcardRepository, () => now)
  await review.execute(U, 'f', 'WRONG')
  now = 20
  await review.execute(U, 'f', 'RIGHT')
  expect((await flashcardRepository.getFlashcards(U))[0]?.reviews).toEqual([
    { result: 'WRONG', reviewedAt: 10 },
    { result: 'RIGHT', reviewedAt: 20 },
  ])

  await new DeleteFlashcardUseCase(flashcardRepository, libraryEntryRepository).execute(U, 'f')
  expect(await stores.flashcards.getAll(U)).toEqual([])
  expect(await stores.flashcardProgress.getAll(U)).toEqual([])
})

test('a hint and an answer template are optional, saved trimmed, kept when not given', async () => {
  const { flashcardRepository, chapterRepository, stores } = createTestRepositories({
    chapters: [testChapter()],
  })
  const add = new AddFlashcardUseCase(flashcardRepository, chapterRepository, () => 'f')
  const update = new UpdateFlashcardUseCase(flashcardRepository)
  const added = await add.execute(U, 'chapter-1', 'Élévateur ?', 'C1-C4', '', [], {
    hint: ' Muscle du cou \n',
    answerTemplate: '\n- Origine :\n- Trajet :  ',
  })
  expect(added).toMatchObject({ hint: 'Muscle du cou', answerTemplate: '- Origine :\n- Trajet :' })
  expect((await stores.flashcards.getAll(U))[0]?.hint).toBe('Muscle du cou')

  await update.execute(U, 'f', 'Élévateur ?', 'Autre réponse')
  expect((await flashcardRepository.getFlashcards(U))[0]).toMatchObject({
    hint: 'Muscle du cou',
    answerTemplate: '- Origine :\n- Trajet :',
  })

  await update.execute(U, 'f', 'Élévateur ?', 'Autre réponse', undefined, {
    hint: ' ',
    answerTemplate: 'Nouveau modèle',
  })
  expect((await flashcardRepository.getFlashcards(U))[0]).toMatchObject({
    hint: '',
    answerTemplate: 'Nouveau modèle',
  })
})

test('flashcards are picked by last result and chapter', () => {
  const pick = new PickFlashcardsUseCase(() => 0.999999)
  const cards = [
    card({ id: 'new' }),
    card({ id: 'wrong', reviews: [{ result: 'WRONG', reviewedAt: 1 }] }),
    card({ id: 'other', chapterId: 'x' }),
  ]
  expect(pick.count(cards, { statuses: new Set(['NEW']), chapterIds: null })).toBe(2)
  expect(
    pick.all(cards, { statuses: new Set(['NEW', 'WRONG']), chapterIds: new Set(['chapter-1']) }),
  ).toEqual(['new', 'wrong'])
  expect(pick.one(cards, { statuses: new Set(['RIGHT']), chapterIds: null })).toEqual([])
})

// Same case as PickFlashcardsUseCaseTest.kt
test('flashcards are picked in creation or alphabetical order', () => {
  const pick = new PickFlashcardsUseCase(() => 0.999999)
  const dated = [
    card({ id: '2', question: 'Quel organite ?', createdAt: 20 }),
    card({ id: '3', question: 'à quoi sert l’ATP ?', createdAt: 30 }),
    card({ id: '1', question: 'Combien de chromosomes ?', createdAt: 10 }),
  ]
  const every = { statuses: new Set(FLASHCARD_STATUSES), chapterIds: null }

  expect(pick.all(dated, every, 'CREATION')).toEqual(['1', '2', '3'])
  expect(pick.all(dated, every, 'ALPHABETICAL')).toEqual(['3', '1', '2'])
  expect(pick.pick(dated, every, { kind: 'ALL', order: 'CREATION' })).toEqual(['1', '2', '3'])
  expect(pick.pick(dated, every, { kind: 'ONE' })).toHaveLength(1)
})

test('review stats count learned flashcards and the last review', () => {
  const definitions = [{ ...testDefinitionText(), level: 'LEVEL_4' as const, practiceDates: [50] }]
  const flashcards = [
    card({ reviews: [{ result: 'RIGHT', reviewedAt: 30 }] }),
    card({ id: 'f2', reviews: [{ result: 'ALMOST', reviewedAt: 90 }] }),
    card({ id: 'f3', chapterId: 'gone' }),
  ]
  expect(reviewStatsByChapter(definitions, flashcards).get('chapter-1')).toEqual({
    flashcards: { learned: 1, total: 2 },
    lastReviewedAt: 90,
    // The definition and the first flashcard, then the other flashcard
    mastery: { RIGHT: 2, HINT: 0, ALMOST: 1, WRONG: 0, NEW: 0 },
  })
  const byCourse = reviewStatsByCourse([testChapter()], definitions, flashcards)
  expect(byCourse.get('course-1')?.flashcards).toEqual({ learned: 1, total: 2 })
  expect(byCourse.size).toBe(1)
})

test('builders stay consistent', () => {
  expect(testFlashcardProgress().flashcardId).toBe(testFlashcardText().id)
  expect(testProgress().definitionId).toBe(testDefinitionText().id)
})
