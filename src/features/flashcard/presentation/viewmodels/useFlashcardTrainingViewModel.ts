import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { ImageInput } from '../../../image/domain/entities/ElementImage'
import type { SaveOutcome } from '../../../image/presentation/viewmodels/useImageEditing'
import { statusOf, type Flashcard, type FlashcardResult } from '../../domain/entities/Flashcard'
import { IsChapterLearnedUseCase } from '../../../learning/domain/usecases/IsChapterLearnedUseCase'
import type { FlashcardDraft } from './flashcardDraft'
import { useFlashcardEditing } from './useFlashcardEditing'
import {
  CorrectReviewUseCase,
  isExactAnswer,
  ReviewFlashcardUseCase,
} from '../../domain/usecases/FlashcardUseCases'

// What happened to one card of the round
export interface FlashcardOutcome {
  readonly flashcardId: string
  readonly question: string
  readonly result: FlashcardResult
}

// One card of the round: the result it got, null when it is still to do, and
// the one it had before the round, null when it was never reviewed
export interface RoundStep {
  readonly previous: FlashcardResult | null
  readonly result: FlashcardResult | null
  readonly done: boolean
}

// Time the judged card takes to leave the screen
export const LEAVE_MILLIS = 250

interface CardState {
  readonly answer: string
  readonly checked: boolean
  // The verdict given in this round. The card can be opened again to change it.
  readonly result: FlashcardResult | null
  // The last result before this round, kept once the card is judged
  readonly previous: FlashcardResult | null
  // The question is shown again during the correction
  readonly questionShown: boolean
  // The user looked at the hint: a right answer then counts as HINT
  readonly hintShown: boolean
  // The answer template was added to the answer, once per card
  readonly templateAdded: boolean
}

const NEW_CARD: CardState = {
  answer: '',
  checked: false,
  result: null,
  previous: null,
  questionShown: false,
  hintShown: false,
  templateAdded: false,
}

// start is the index the page was opened at: after a reload, the cards before
// it were done, even if their answers are lost. cards holds what was done on
// each card, by index in the round.
interface Round {
  readonly start: number
  readonly cards: ReadonlyMap<number, CardState>
}

// The template on its own line after the answer, or alone when nothing is written yet
export const withTemplate = (answer: string, template: string): string =>
  answer.trim() === '' ? template : `${answer.trimEnd()}\n${template}`

// Same behaviour as FlashcardTrainingViewModel on Android. The round is in
// the address (ids and index); its results stay here for the recap, and to
// show a card again as it was left. onShow opens the card at an index,
// onChapterLearned is called after the result that completes a chapter.
export function useFlashcardTrainingViewModel(
  userId: string,
  ids: readonly string[],
  index: number,
  onShow: (index: number) => void,
  onChapterLearned: () => void,
) {
  const { definitionRepository, flashcardRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      review: new ReviewFlashcardUseCase(flashcardRepository),
      correct: new CorrectReviewUseCase(flashcardRepository),
      isChapterLearned: new IsChapterLearnedUseCase(definitionRepository, flashcardRepository),
    }),
    [definitionRepository, flashcardRepository],
  )
  const editing = useFlashcardEditing(userId)
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)
  const [round, setRound] = useState<Round>(() => ({ start: index, cards: new Map() }))
  // The card that was just judged, until another one is opened
  const [judged, setJudged] = useState<{
    readonly index: number
    readonly result: FlashcardResult
  } | null>(null)
  const [showRecap, setShowRecap] = useState(false)

  useEffect(
    () => flashcardRepository.observeFlashcards(userId, setFlashcards),
    [flashcardRepository, userId],
  )

  const byId = useMemo(() => new Map((flashcards ?? []).map((it) => [it.id, it])), [flashcards])
  // Each card of the round starts from an empty answer
  const current = round.cards.get(index) ?? NEW_CARD
  const change = (changes: Partial<CardState>) =>
    setRound({ ...round, cards: new Map(round.cards).set(index, { ...current, ...changes }) })
  // Saves a verdict, the first one of the round or the one that replaces it
  const save = async (card: Flashcard, result: FlashcardResult) => {
    const action = current.result === null ? actions.review : actions.correct
    await action.execute(userId, card.id, result)
    // Only the result that makes the difference: training a learned flashcard does not count
    if (statusOf(card) === 'RIGHT' || result !== 'RIGHT') return
    if (await actions.isChapterLearned.execute(userId, card.chapterId)) onChapterLearned()
  }
  const leaving = judged?.index === index ? judged.result : null
  const flashcard = byId.get(ids[index] ?? '')
  const exact = flashcard !== undefined && isExactAnswer(flashcard.answer, current.answer)
  // What a right answer is worth on this card
  const rightResult: FlashcardResult = current.hintShown ? 'HINT' : 'RIGHT'
  const canShowHint = flashcard !== undefined && flashcard.hint !== '' && !current.checked
  const canAddTemplate =
    flashcard !== undefined &&
    flashcard.answerTemplate !== '' &&
    !current.checked &&
    !current.templateAdded
  const isDone = (position: number) =>
    position < round.start || (round.cards.get(position)?.result ?? null) !== null
  const canGoBack = index > 0 && leaving === null
  const canGoForward = isDone(index) && leaving === null
  // In the order of the round, whatever the order the cards were judged in
  const outcomes = ids.flatMap((flashcardId, position): FlashcardOutcome[] => {
    const result = round.cards.get(position)?.result ?? null
    return result === null
      ? []
      : [{ flashcardId, question: byId.get(flashcardId)?.question ?? '', result }]
  })

  // Every card of the round, for the progress bar. After a reload, the cards
  // done before have the result saved then.
  const steps = ids.map((flashcardId, position): RoundStep => {
    const card = round.cards.get(position)
    const given = card?.result ?? null
    const saved = byId.get(flashcardId)?.reviews.at(-1)?.result ?? null
    return {
      previous: given === null ? saved : (card?.previous ?? null),
      result: given ?? (position < round.start ? saved : null),
      done: isDone(position),
    }
  })

  // The next card, or the recap at the end
  const advance = useCallback(() => {
    if (index < ids.length - 1) onShow(index + 1)
    else setShowRecap(true)
  }, [index, ids.length, onShow])

  // Once the judged card has left
  useEffect(() => {
    if (leaving === null) return undefined
    const timer = setTimeout(advance, LEAVE_MILLIS)
    return () => clearTimeout(timer)
  }, [leaving, advance])

  return {
    loading: flashcards === null,
    flashcard,
    answer: current.answer,
    checked: current.checked,
    exact,
    result: current.result,
    // Last result of the card before this round
    previous: steps[index]?.previous ?? null,
    leaving,
    questionShown: current.questionShown,
    hintShown: current.hintShown,
    templateAdded: current.templateAdded,
    rightResult,
    canShowHint,
    canAddTemplate,
    position: index + 1,
    total: ids.length,
    // Cards still to judge, the one on screen included
    remaining: steps.filter((it) => !it.done).length,
    steps,
    canGoBack,
    canGoForward,
    outcomes,
    showRecap,
    // Opens the card before, as it was left; from the recap, the last card
    goBack: () => {
      setJudged(null)
      if (showRecap) setShowRecap(false)
      else if (canGoBack) onShow(index - 1)
    },
    // From a card already judged, without judging it again
    goForward: () => {
      if (!canGoForward) return
      setJudged(null)
      advance()
    },
    setAnswer: (answer: string) => {
      if (!current.checked) change({ answer })
    },
    // Shows the hint before the answer is validated; it stays shown for the card
    showHint: () => {
      if (canShowHint) change({ hintShown: true })
    },
    // Adds the answer template at the end of the answer, keeping what was
    // written. It cannot be taken back.
    addTemplate: () => {
      if (flashcard && canAddTemplate) {
        change({
          answer: withTemplate(current.answer, flashcard.answerTemplate),
          templateAdded: true,
        })
      }
    },
    // Turns the card over: the answer can no longer change
    validate: () => {
      if (flashcard && !current.checked) change({ checked: true })
    },
    // Shows the question again during the correction, then the answer
    turn: () => {
      if (current.checked && leaving === null) change({ questionShown: !current.questionShown })
    },
    // Saves the result right away, then lets the card leave the screen. A
    // right answer found with the hint is saved as HINT. On a card already
    // judged in the round, the new verdict replaces the first one.
    judge: (verdict: FlashcardResult) => {
      if (!flashcard || !current.checked || leaving !== null) return
      const result = verdict === 'RIGHT' ? rightResult : verdict
      if (current.result !== result) void save(flashcard, result)
      change({ result, previous: steps[index]?.previous ?? null })
      setJudged({ index, result })
    },
    // Fixes the flashcard and its images from its correction; the answer is compared again
    // with the fixed one, which can make it exact
    editFlashcard: async (
      draft: FlashcardDraft,
      images: readonly ImageInput[],
    ): Promise<SaveOutcome> =>
      flashcard && current.checked && leaving === null
        ? editing.save(flashcard, draft, images)
        : { status: 'INVALID' },
    imageQuota: editing.imageQuota,
    // The missed cards of the round, for "Refaire les ratées"
    missedIds: [
      ...new Set(outcomes.filter((it) => it.result === 'WRONG').map((it) => it.flashcardId)),
    ],
    // A new round starts without results, every card empty
    restart: () => {
      setRound({ start: 0, cards: new Map() })
      setJudged(null)
      setShowRecap(false)
    },
  }
}
