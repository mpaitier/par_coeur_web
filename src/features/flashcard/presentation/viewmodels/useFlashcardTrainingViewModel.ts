import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Flashcard, FlashcardResult } from '../../domain/entities/Flashcard'
import type { FlashcardDraft } from './flashcardDraft'
import {
  isExactAnswer,
  ReviewFlashcardUseCase,
  UpdateFlashcardUseCase,
} from '../../domain/usecases/FlashcardUseCases'

// What happened to one card of the round
export interface FlashcardOutcome {
  readonly flashcardId: string
  readonly question: string
  readonly result: FlashcardResult
}

// Time the judged card takes to leave the screen
export const LEAVE_MILLIS = 250

interface CardState {
  // Round and index the state belongs to: a new card starts empty
  readonly key: string
  readonly answer: string
  readonly checked: boolean
  readonly leaving: FlashcardResult | null
  // The question is shown again during the correction
  readonly questionShown: boolean
  // The user looked at the hint: a right answer then counts as HINT
  readonly hintShown: boolean
  // The answer template was added to the answer, once per card
  readonly templateAdded: boolean
}

const newCard = (key: string): CardState => ({
  key,
  answer: '',
  checked: false,
  leaving: null,
  questionShown: false,
  hintShown: false,
  templateAdded: false,
})

// The template on its own line after the answer, or alone when nothing is written yet
export const withTemplate = (answer: string, template: string): string =>
  answer.trim() === '' ? template : `${answer.trimEnd()}\n${template}`

// Same behaviour as FlashcardTrainingViewModel on Android. The round is in
// the address (ids and index); its results stay here for the recap.
export function useFlashcardTrainingViewModel(
  userId: string,
  ids: readonly string[],
  index: number,
  onNext: () => void,
) {
  const { flashcardRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      review: new ReviewFlashcardUseCase(flashcardRepository),
      update: new UpdateFlashcardUseCase(flashcardRepository),
    }),
    [flashcardRepository],
  )
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)
  // Goes up with "Refaire les ratées": the same card starts again from empty
  const [round, setRound] = useState(0)
  const key = `${round}:${index}`
  const [card, setCard] = useState<CardState>(() => newCard(key))
  const [outcomes, setOutcomes] = useState<readonly FlashcardOutcome[]>([])
  const [showRecap, setShowRecap] = useState(false)

  useEffect(
    () => flashcardRepository.observeFlashcards(userId, setFlashcards),
    [flashcardRepository, userId],
  )

  // Each card of the round starts from an empty answer
  const current: CardState = card.key === key ? card : newCard(key)
  const flashcard = flashcards?.find((it) => it.id === ids[index])
  const exact = flashcard !== undefined && isExactAnswer(flashcard.answer, current.answer)
  // What a right answer is worth on this card
  const rightResult: FlashcardResult = current.hintShown ? 'HINT' : 'RIGHT'
  const canShowHint = flashcard !== undefined && flashcard.hint !== '' && !current.checked
  const canAddTemplate =
    flashcard !== undefined &&
    flashcard.answerTemplate !== '' &&
    !current.checked &&
    !current.templateAdded

  // Once the judged card has left: the next one, or the recap at the end
  useEffect(() => {
    if (current.leaving === null) return undefined
    const timer = setTimeout(() => {
      if (index < ids.length - 1) onNext()
      else setShowRecap(true)
    }, LEAVE_MILLIS)
    return () => clearTimeout(timer)
  }, [current.leaving, index, ids.length, onNext])

  return {
    loading: flashcards === null,
    flashcard,
    answer: current.answer,
    checked: current.checked,
    exact,
    leaving: current.leaving,
    questionShown: current.questionShown,
    hintShown: current.hintShown,
    templateAdded: current.templateAdded,
    rightResult,
    canShowHint,
    canAddTemplate,
    position: index + 1,
    total: ids.length,
    outcomes,
    showRecap,
    setAnswer: (answer: string) => {
      if (!current.checked) setCard({ ...current, answer })
    },
    // Shows the hint before the answer is validated; it stays shown for the card
    showHint: () => {
      if (canShowHint) setCard({ ...current, hintShown: true })
    },
    // Adds the answer template at the end of the answer, keeping what was
    // written. It cannot be taken back.
    addTemplate: () => {
      if (flashcard && canAddTemplate) {
        setCard({
          ...current,
          answer: withTemplate(current.answer, flashcard.answerTemplate),
          templateAdded: true,
        })
      }
    },
    // Turns the card over: the answer can no longer change
    validate: () => {
      if (flashcard && !current.checked) setCard({ ...current, checked: true })
    },
    // Shows the question again during the correction, then the answer
    turn: () => {
      if (current.checked && current.leaving === null) {
        setCard({ ...current, questionShown: !current.questionShown })
      }
    },
    // Saves the result right away, then lets the card leave the screen. A
    // right answer found with the hint is saved as HINT.
    judge: (judged: FlashcardResult) => {
      if (!flashcard || !current.checked || current.leaving !== null) return
      const result = judged === 'RIGHT' ? rightResult : judged
      void actions.review.execute(userId, flashcard.id, result)
      setOutcomes((list) => [
        ...list,
        { flashcardId: flashcard.id, question: flashcard.question, result },
      ])
      setCard({ ...current, leaving: result })
    },
    // Fixes the flashcard from its correction; the answer is compared again
    // with the fixed one, which can make it exact
    editFlashcard: (draft: FlashcardDraft) => {
      if (!flashcard || !current.checked || current.leaving !== null) return
      void actions.update.execute(
        userId,
        flashcard.id,
        draft.question,
        draft.answer,
        undefined,
        draft,
      )
    },
    // The missed cards of the round, for "Refaire les ratées"
    missedIds: [
      ...new Set(outcomes.filter((it) => it.result === 'WRONG').map((it) => it.flashcardId)),
    ],
    // A new round starts without results
    restart: () => {
      setOutcomes([])
      setShowRecap(false)
      setRound((value) => value + 1)
    },
  }
}
