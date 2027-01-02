import { useCallback, useEffect, useMemo, useReducer, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Definition } from '../../../definition/domain/entities/Definition'
import { UpdateDefinitionUseCase } from '../../../definition/domain/usecases/DefinitionUseCases'
import {
  blanksOf,
  isExact,
  type BlankPageResult,
  type Exercise,
} from '../../domain/entities/Exercise'
import { isLearned, type LearningLevel } from '../../domain/entities/LearningLevel'
import { buildExercise } from '../../domain/usecases/buildExercise'
import { checkBlankPage, correctBlanks } from '../../domain/usecases/checkExercise'
import { IsChapterLearnedUseCase } from '../../domain/usecases/IsChapterLearnedUseCase'
import { ReviewDefinitionUseCase } from '../../domain/usecases/LearningUseCases'

// What happened to one definition of a series: the last attempt counts.
// level is the level after the exercise.
export interface ExerciseOutcome {
  readonly position: number
  readonly term: string
  readonly passed: boolean
  readonly level: LearningLevel
}

// answers holds what was typed in each blank (for FIRST_LETTER, the letters
// after the given one). placed maps a blank to the index of the word placed
// in it (PLACE_WORDS). correct or blankPage are set once checked, given then
// keeps the complete word given in each blank. A blank page with differences
// waits for the verdict of the user (accepted). Typed blanks with wrong
// answers wait too: the user counts them as right or wrong (blanksAccepted),
// or tries again. Same fields as ExerciseUiState.kt.
interface AttemptState {
  // Index in the series and attempt number the exercise was built for
  readonly builtFor: string | null
  // null when the definition no longer exists
  readonly exercise: Exercise | null
  readonly answers: ReadonlyMap<number, string>
  readonly placed: ReadonlyMap<number, number>
  readonly selectedBlank: number | null
  readonly blankPageText: string
  readonly correct: ReadonlySet<number> | null
  readonly given: ReadonlyMap<number, string>
  readonly blanksAccepted: boolean | null
  readonly blankPage: BlankPageResult | null
  readonly accepted: boolean | null
}

const EMPTY_ATTEMPT: AttemptState = {
  builtFor: null,
  exercise: null,
  answers: new Map(),
  placed: new Map(),
  selectedBlank: null,
  blankPageText: '',
  correct: null,
  given: new Map(),
  blanksAccepted: null,
  blankPage: null,
  accepted: null,
}

type Action =
  | { type: 'BUILD'; key: string; exercise: Exercise | null }
  | { type: 'SELECT_BLANK'; index: number }
  | { type: 'PLACE_CHOICE'; choice: number }
  | { type: 'ANSWER'; index: number; text: string }
  | { type: 'BLANK_PAGE_TEXT'; text: string }
  | {
      type: 'CHECKED'
      correct: ReadonlySet<number> | null
      given: ReadonlyMap<number, string>
      blankPage: BlankPageResult | null
    }
  | { type: 'JUDGE'; accepted: boolean }
  | { type: 'JUDGE_BLANKS'; accepted: boolean }
  | { type: 'EDITED'; term: string; content: string; blankPage: BlankPageResult | null }

const isChecked = (s: AttemptState) => s.correct !== null || s.blankPage !== null

// Checked blanks that do not match the expected word
function wrongBlanksOf(s: AttemptState): ReadonlySet<number> {
  const correct = s.correct
  if (correct === null || s.exercise === null) return new Set()
  return new Set(
    blanksOf(s.exercise)
      .map((blank) => blank.index)
      .filter((index) => !correct.has(index)),
  )
}

// Typed answers can hold a typo: the user decides whether the wrong ones
// count. Placed words (level 1) are always spelled right, so never judged.
const awaitsBlanksVerdict = (s: AttemptState) =>
  s.correct !== null &&
  s.exercise?.kind !== 'PLACE_WORDS' &&
  wrongBlanksOf(s).size > 0 &&
  s.blanksAccepted === null

// The result is known once the user has given a verdict on what the
// correction could not decide
const isDecided = (s: AttemptState) =>
  s.blankPage !== null
    ? isExact(s.blankPage) || s.accepted !== null
    : s.correct !== null && !awaitsBlanksVerdict(s)

const isPassed = (s: AttemptState) =>
  s.blankPage !== null
    ? isExact(s.blankPage) || s.accepted === true
    : s.correct !== null &&
      s.exercise !== null &&
      (s.correct.size === blanksOf(s.exercise).length || s.blanksAccepted === true)

function reduce(state: AttemptState, action: Action): AttemptState {
  if (action.type === 'BUILD')
    return { ...EMPTY_ATTEMPT, builtFor: action.key, exercise: action.exercise }
  const exercise = state.exercise
  if (!exercise) return state
  switch (action.type) {
    case 'SELECT_BLANK': {
      if (isChecked(state)) return state
      // Clicking a filled blank sends its word back to the list
      const placed = new Map(state.placed)
      placed.delete(action.index)
      return { ...state, selectedBlank: action.index, placed }
    }
    case 'PLACE_CHOICE': {
      if (isChecked(state) || [...state.placed.values()].includes(action.choice)) return state
      // The word goes to the selected blank, or to the first empty one
      const target =
        state.selectedBlank ??
        blanksOf(exercise).find((blank) => !state.placed.has(blank.index))?.index
      if (target === undefined) return state
      return {
        ...state,
        placed: new Map(state.placed).set(target, action.choice),
        selectedBlank: null,
      }
    }
    case 'ANSWER':
      return isChecked(state)
        ? state
        : { ...state, answers: new Map(state.answers).set(action.index, action.text) }
    case 'BLANK_PAGE_TEXT':
      return isChecked(state) ? state : { ...state, blankPageText: action.text }
    case 'CHECKED':
      return {
        ...state,
        correct: action.correct,
        given: action.given,
        blankPage: action.blankPage,
        selectedBlank: null,
      }
    case 'JUDGE_BLANKS':
      return awaitsBlanksVerdict(state) ? { ...state, blanksAccepted: action.accepted } : state
    case 'JUDGE':
      return state.blankPage === null || isDecided(state)
        ? state
        : { ...state, accepted: action.accepted }
    case 'EDITED':
      return {
        ...state,
        exercise: { ...exercise, term: action.term, content: action.content },
        blankPage: action.blankPage,
      }
  }
}

// Complete words given by the user, whatever the kind of exercise
function fullAnswers(state: AttemptState, exercise: Exercise): Map<number, string> {
  switch (exercise.kind) {
    case 'PLACE_WORDS':
      return new Map(
        [...state.placed].map(([blank, choice]) => [blank, exercise.choices[choice] ?? '']),
      )
    case 'FIRST_LETTER':
      return new Map(
        blanksOf(exercise).map((blank) => [
          blank.index,
          blank.answer.slice(0, 1) + (state.answers.get(blank.index) ?? ''),
        ]),
      )
    default:
      return new Map(state.answers)
  }
}

// Same behaviour as ExerciseViewModel on Android: one exercise per
// definition of the series, at its next step; every result is recorded as
// soon as it is known, so a series stopped halfway keeps its progress.
// onChapterLearned is called after the result that completes a chapter.
export function useExerciseViewModel(
  userId: string,
  ids: readonly string[],
  index: number,
  onChapterLearned: () => void,
) {
  const { definitionRepository, flashcardRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      review: new ReviewDefinitionUseCase(definitionRepository),
      update: new UpdateDefinitionUseCase(definitionRepository),
      isChapterLearned: new IsChapterLearnedUseCase(definitionRepository, flashcardRepository),
    }),
    [definitionRepository, flashcardRepository],
  )
  const [definitions, setDefinitions] = useState<readonly Definition[] | null>(null)
  const [state, dispatch] = useReducer(reduce, EMPTY_ATTEMPT)
  const [attempt, setAttempt] = useState(0)
  const [outcomes, setOutcomes] = useState<readonly ExerciseOutcome[]>([])
  const [showRecap, setShowRecap] = useState(false)

  useEffect(
    () => definitionRepository.observeDefinitions(userId, setDefinitions),
    [definitionRepository, userId],
  )

  const definitionId = ids[index]
  const key = `${index}:${attempt}`
  const definition = definitions?.find((it) => it.id === definitionId)

  // A new exercise for each definition of the series and each attempt, from
  // the definition as it is at that moment
  useEffect(() => {
    if (definitions === null || state.builtFor === key) return
    dispatch({ type: 'BUILD', key, exercise: definition ? buildExercise(definition) : null })
  }, [definitions, definition, key, state.builtFor])

  // Saves the result, then keeps it for the recap in place of an earlier attempt
  const record = useCallback(
    async (reviewed: Definition, passed: boolean) => {
      const level = await actions.review.execute(userId, reviewed, passed)
      const position = index + 1
      setOutcomes((current) =>
        [
          ...current.filter((it) => it.position !== position),
          { position, term: reviewed.term, passed, level },
        ].sort((a, b) => a.position - b.position),
      )
      // Only the result that makes the difference: training a learned definition does not count
      if (isLearned(reviewed.level) || !isLearned(level)) return
      if (await actions.isChapterLearned.execute(userId, reviewed.chapterId)) onChapterLearned()
    },
    [actions, userId, index, onChapterLearned],
  )

  const exercise = state.exercise
  const ready = state.builtFor === key
  const checked = isChecked(state)
  const decided = isDecided(state)
  const total = ids.length
  const hasNext = index < total - 1
  const canCheck =
    exercise !== null &&
    !checked &&
    (exercise.kind === 'BLANK_PAGE'
      ? state.blankPageText.trim() !== ''
      : exercise.kind === 'PLACE_WORDS'
        ? blanksOf(exercise).every((blank) => state.placed.has(blank.index))
        : blanksOf(exercise).every((blank) => (state.answers.get(blank.index) ?? '').trim() !== ''))

  return {
    loading: !ready,
    exercise,
    state,
    position: index + 1,
    total,
    hasNext,
    checked,
    decided,
    passed: isPassed(state),
    canCheck,
    // A new attempt starts from empty fields
    attempt,
    outcomes,
    showRecap,
    // The recap is offered once the last definition of a series is done
    canShowRecap: total > 1 && !hasNext && decided,
    selectBlank: (blank: number) => dispatch({ type: 'SELECT_BLANK', index: blank }),
    placeChoice: (choice: number) => dispatch({ type: 'PLACE_CHOICE', choice }),
    setAnswer: (blank: number, text: string) => dispatch({ type: 'ANSWER', index: blank, text }),
    setBlankPageText: (text: string) => dispatch({ type: 'BLANK_PAGE_TEXT', text }),
    // Corrects the exercise and records the result: the level goes up if passed
    check: () => {
      if (!exercise || !definition || !canCheck) return
      const given = exercise.kind === 'BLANK_PAGE' ? new Map() : fullAnswers(state, exercise)
      const next: AttemptState =
        exercise.kind === 'BLANK_PAGE'
          ? { ...state, blankPage: checkBlankPage(exercise.content, state.blankPageText) }
          : { ...state, correct: correctBlanks(exercise, given), given }
      dispatch({ type: 'CHECKED', correct: next.correct, given, blankPage: next.blankPage })
      if (isDecided(next)) void record(definition, isPassed(next))
    },
    wrongBlanks: wrongBlanksOf(state),
    awaitsBlanksVerdict: awaitsBlanksVerdict(state),
    // The user counts the answers as right (only typos) or wrong, and the
    // result is recorded. Trying again instead (retry) records nothing.
    judgeBlanks: (accepted: boolean) => {
      if (!definition || !awaitsBlanksVerdict(state)) return
      dispatch({ type: 'JUDGE_BLANKS', accepted })
      void record(definition, isPassed({ ...state, blanksAccepted: accepted }))
    },
    // The user decides whether the differences of the blank page invalidate it
    judgeBlankPage: (accepted: boolean) => {
      if (!definition || state.blankPage === null || decided) return
      dispatch({ type: 'JUDGE', accepted })
      void record(definition, isExact(state.blankPage) || accepted)
    },
    // Fixes the definition from its correction. A blank page still waiting
    // for the verdict is compared again with the fixed text: fixing a typo
    // can make the copy exact. The blanks of levels 1 to 3 come from the old
    // text; the next exercise uses the new one.
    editDefinition: async (term: string, content: string) => {
      if (!definition || !checked || !exercise) return
      const saved = await actions.update.execute(userId, definition.id, term, content)
      if (!saved) return
      const updated = (await definitionRepository.getDefinitions(userId)).find(
        (it) => it.id === definition.id,
      )
      if (!updated) return
      const blankPage =
        state.blankPage === null || decided
          ? state.blankPage
          : checkBlankPage(updated.content, state.blankPageText)
      dispatch({ type: 'EDITED', term: updated.term, content: updated.content, blankPage })
      if (!decided && blankPage !== null && isExact(blankPage)) void record(updated, true)
    },
    retry: () => setAttempt((value) => value + 1),
    openRecap: () => setShowRecap(true),
  }
}
