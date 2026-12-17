import { testDefinitionText, testProgress } from '../../../test/builders'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import type { Definition } from '../../definition/domain/entities/Definition'
import { blanksOf, errorCount, isExact } from './entities/Exercise'
import { afterExercise } from './entities/LearningLevel'
import { buildExercise } from './usecases/buildExercise'
import { checkBlankPage, correctBlanks } from './usecases/checkExercise'
import {
  PickExerciseDefinitionsUseCase,
  ReviewDefinitionUseCase,
} from './usecases/LearningUseCases'
import { isCorrectAnswer, isImportantWord, tokenize } from './usecases/textAnalysis'
import { diffCharacters } from './usecases/textDiff'

// Always the first possible choice: shuffles keep the order
const noShuffle = () => 0.999999

const definition = (overrides: Partial<Definition> = {}): Definition => ({
  ...testDefinitionText(),
  level: 'NOT_STARTED',
  practiceDates: [],
  ...overrides,
})

const CONTENT = 'L’énergie cinétique dépend de la masse et de la vitesse.'

describe('text analysis', () => {
  test('words and separators, the elided article apart', () => {
    expect(tokenize('L’énergie, c’est 2 fois plus-que')).toEqual([
      { text: 'L', isWord: true },
      { text: '’', isWord: false },
      { text: 'énergie', isWord: true },
      { text: ', ', isWord: false },
      { text: 'c', isWord: true },
      { text: '’', isWord: false },
      { text: 'est', isWord: true },
      { text: ' 2 ', isWord: false },
      { text: 'fois', isWord: true },
      { text: ' ', isWord: false },
      { text: 'plus-que', isWord: true },
    ])
  })

  test('short and common words are not worth a blank', () => {
    expect(isImportantWord('énergie')).toBe(true)
    expect(isImportantWord('de')).toBe(false)
    expect(isImportantWord('être')).toBe(false)
    expect(isImportantWord('Très')).toBe(false)
  })

  test('answers ignore case and accents', () => {
    expect(isCorrectAnswer('énergie', ' Energie ')).toBe(true)
    expect(isCorrectAnswer('énergie', 'energies')).toBe(false)
  })
})

describe('buildExercise', () => {
  test('a new definition gets words to place, a quarter of the important words', () => {
    const exercise = buildExercise(definition({ content: CONTENT }), noShuffle)
    expect(exercise.kind).toBe('PLACE_WORDS')
    expect(exercise.targetLevel).toBe('LEVEL_1_FEW_BLANKS')
    // énergie, cinétique, dépend, masse, vitesse: 5 important words, 25 % -> 1
    expect(blanksOf(exercise).map((it) => it.answer)).toHaveLength(1)
    expect(exercise.choices).toEqual(blanksOf(exercise).map((it) => it.answer))
    expect(exercise.parts.map((it) => (it.type === 'TEXT' ? it.text : it.answer)).join('')).toBe(
      CONTENT,
    )
  })

  test('many blanks hide half of the important words', () => {
    const exercise = buildExercise(
      definition({ content: CONTENT, level: 'LEVEL_1_FEW_BLANKS' }),
      noShuffle,
    )
    expect(exercise.targetLevel).toBe('LEVEL_1_MANY_BLANKS')
    expect(blanksOf(exercise)).toHaveLength(3)
    expect(blanksOf(exercise).map((it) => it.index)).toEqual([0, 1, 2])
  })

  test('each level has its exercise, the blank page once learned', () => {
    const kind = (level: Definition['level']) => buildExercise(definition({ level })).kind
    expect(kind('LEVEL_1_MANY_BLANKS')).toBe('FIRST_LETTER')
    expect(kind('LEVEL_2_MANY_BLANKS')).toBe('EMPTY_BLANKS')
    expect(kind('LEVEL_3_MANY_BLANKS')).toBe('BLANK_PAGE')
    const learned = buildExercise(definition({ level: 'LEVEL_4' }))
    expect(learned).toMatchObject({ kind: 'BLANK_PAGE', targetLevel: 'LEVEL_4', parts: [] })
  })

  test('a text of short words still gets blanks', () => {
    const exercise = buildExercise(definition({ content: 'Il y a de la vie.' }), noShuffle)
    expect(blanksOf(exercise).length).toBeGreaterThan(0)
  })
})

describe('correction', () => {
  test('every blank must be right', () => {
    const exercise = buildExercise(
      definition({ content: CONTENT, level: 'LEVEL_2_FEW_BLANKS' }),
      noShuffle,
    )
    const blanks = blanksOf(exercise)
    const right = new Map(blanks.map((it) => [it.index, it.answer.toUpperCase()]))
    expect(correctBlanks(exercise, right).size).toBe(blanks.length)
    const oneWrong = new Map(right).set(0, 'faux')
    expect(correctBlanks(exercise, oneWrong).has(0)).toBe(false)
  })

  test('a blank page ignores the spaces around and the kind of line breaks', () => {
    expect(isExact(checkBlankPage('Ligne 1\nLigne 2', '  Ligne 1\r\nLigne 2 \n'))).toBe(true)
    const result = checkBlankPage('masse', 'mase!')
    expect(isExact(result)).toBe(false)
    expect(errorCount(result)).toBe(2)
  })

  test('the differences show what is missing and what is extra', () => {
    expect(diffCharacters('chat', 'chapo')).toEqual([
      { text: 'cha', kind: 'SAME' },
      { text: 'po', kind: 'EXTRA' },
      { text: 't', kind: 'MISSING' },
    ])
    expect(diffCharacters('', '')).toEqual([])
  })
})

test('a passed exercise moves up, a failed one keeps the level', () => {
  expect(afterExercise('LEVEL_2_FEW_BLANKS', true)).toBe('LEVEL_2_MANY_BLANKS')
  expect(afterExercise('LEVEL_2_FEW_BLANKS', false)).toBe('LEVEL_2_FEW_BLANKS')
  expect(afterExercise('LEVEL_4', true)).toBe('LEVEL_4')
})

test('an exercise creates the progress, then adds to its history', async () => {
  const { definitionRepository, stores } = createTestRepositories({
    definitions: [testDefinitionText()],
  })
  let now = 100
  const review = new ReviewDefinitionUseCase(definitionRepository, () => now)
  const [first] = await definitionRepository.getDefinitions(U)
  expect(await review.execute(U, first!, true)).toBe('LEVEL_1_FEW_BLANKS')
  now = 200
  const [second] = await definitionRepository.getDefinitions(U)
  expect(await review.execute(U, second!, false)).toBe('LEVEL_1_FEW_BLANKS')
  expect(await stores.progress.getAll(U)).toEqual([
    { definitionId: 'definition-1', level: 'LEVEL_1_FEW_BLANKS', practiceDates: [100, 200] },
  ])
})

describe('markdown', () => {
  const markdown =
    'La **mitochondrie** produit l’_énergie_ de la cellule :\n- respiration\n- [ ] fermentation'
  const plain = 'La mitochondrie produit l’énergie de la cellule :\n\nrespiration\nfermentation'

  test('the blanks are made in the plain text', () => {
    const exercise = buildExercise(
      definition({ content: markdown, level: 'LEVEL_1_MANY_BLANKS' }),
      noShuffle,
    )
    const rebuilt = exercise.parts
      .map((part) => (part.type === 'TEXT' ? part.text : part.answer))
      .join('')
    expect(rebuilt).toBe(plain)
    expect(exercise.content).toBe(markdown)
  })

  test('a blank page is compared without the markdown on both sides', () => {
    expect(isExact(checkBlankPage(markdown, plain))).toBe(true)
    expect(isExact(checkBlankPage(markdown, markdown))).toBe(true)
  })
})

describe('PickExerciseDefinitionsUseCase', () => {
  const definitions = [
    definition({ id: 'new' }),
    definition({ id: 'mid', level: 'LEVEL_2_MANY_BLANKS' }),
    definition({ id: 'done', level: 'LEVEL_4' }),
    definition({ id: 'other', chapterId: 'other', level: 'LEVEL_2_MANY_BLANKS' }),
  ]
  const pick = new PickExerciseDefinitionsUseCase(noShuffle)

  test('keeps the levels between the bounds, in the chosen chapters', () => {
    const filter = {
      from: 'LEVEL_1_MANY_BLANKS',
      to: 'LEVEL_3_MANY_BLANKS',
      chapterIds: null,
    } as const
    expect(pick.count(definitions, filter)).toBe(2)
    expect(pick.all(definitions, { ...filter, chapterIds: new Set(['chapter-1']) }).sort()).toEqual(
      ['mid'],
    )
  })

  test('one at random, or none when nothing matches', () => {
    expect(pick.one(definitions, { from: 'LEVEL_4', to: 'LEVEL_4', chapterIds: null })).toEqual([
      'done',
    ])
    expect(
      pick.one(definitions, { from: 'LEVEL_4', to: 'LEVEL_4', chapterIds: new Set(['x']) }),
    ).toEqual([])
  })

  // Same cases as PickExerciseDefinitionsUseCaseTest.kt
  const everyLevel = { from: 'NOT_STARTED', to: 'LEVEL_4', chapterIds: null } as const
  const dated = [
    definition({ id: 'noyau', term: 'Noyau', createdAt: 20 }),
    definition({ id: 'atome', term: 'atome', createdAt: 30 }),
    definition({ id: 'electron', term: 'Électron', createdAt: 10 }),
    definition({ id: 'old-b', term: 'Boson', createdAt: 0 }),
    definition({ id: 'old-a', term: 'Anion', createdAt: 0 }),
  ]

  test('all of them in creation order, the oldest first', () => {
    expect(pick.all(dated, everyLevel, 'CREATION')).toEqual([
      'old-a',
      'old-b',
      'electron',
      'noyau',
      'atome',
    ])
  })

  test('all of them in alphabetical order, accents and case ignored', () => {
    expect(pick.all(dated, everyLevel, 'ALPHABETICAL')).toEqual([
      'old-a',
      'atome',
      'old-b',
      'electron',
      'noyau',
    ])
  })

  test('the series picks one or all of them', () => {
    expect(pick.pick(dated, everyLevel, { kind: 'ONE' })).toHaveLength(1)
    expect(pick.pick(dated, everyLevel, { kind: 'ALL', order: 'ALPHABETICAL' })).toEqual(
      pick.all(dated, everyLevel, 'ALPHABETICAL'),
    )
    const shuffledIds = pick.pick(dated, everyLevel, { kind: 'ALL', order: 'RANDOM' })
    expect([...shuffledIds].sort()).toEqual(dated.map((it) => it.id).sort())
  })
})

test('builders stay consistent', () => {
  expect(testProgress().definitionId).toBe(testDefinitionText().id)
})
