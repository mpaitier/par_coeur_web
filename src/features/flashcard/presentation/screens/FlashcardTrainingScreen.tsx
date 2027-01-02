import { useCallback, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { flashcardTrainingPath, Routes, type ExerciseState } from '../../../../navigation/routes'
import { ConfettiExplosion } from '../../../../shared/components/confetti/ConfettiExplosion'
import { Button } from '../../../../shared/components/Button'
import { IconButton } from '../../../../shared/components/IconButton'
import { MarkdownText } from '../../../../shared/components/markdown/MarkdownText'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { shuffled } from '../../../learning/domain/usecases/random'
import type { FlashcardResult } from '../../domain/entities/Flashcard'
import { AnswerField } from '../components/AnswerField'
import { BigFlashcard, type SwipeDirection } from '../components/BigFlashcard'
import { EditFlashcardDialog } from '../components/EditFlashcardDialog'
import { RESULT_COLORS, RESULT_LABELS } from '../components/resultLabels'
import { ImageAside } from '../../../image/presentation/components/ImageAside'
import { ImageGallery } from '../../../image/presentation/components/ImageGallery'
import { ResultBadge } from '../components/ResultMark'
import { RoundProgress } from '../components/RoundProgress'
import { useArrowSwipe } from '../components/useArrowSwipe'
import { useSpaceToTurn } from '../components/useSpaceToTurn'
import { useFlashcardTrainingViewModel } from '../viewmodels/useFlashcardTrainingViewModel'
import styles from './FlashcardScreens.module.css'

const JUDGE_LABELS: Record<FlashcardResult, string> = {
  WRONG: 'Non',
  ALMOST: 'Un peu',
  HINT: 'Oui, avec l’indice',
  RIGHT: 'Oui',
}
const remainingLabel = (remaining: number): string =>
  remaining === 0
    ? 'Toutes les cartes sont faites'
    : remaining === 1
      ? 'Encore 1 carte à faire'
      : `Encore ${remaining} cartes à faire`

// The card leaves to the left when wrong, down when almost, right when right,
// and is swiped the same way
const LEAVE: Record<FlashcardResult, SwipeDirection> = {
  WRONG: 'left',
  ALMOST: 'down',
  HINT: 'right',
  RIGHT: 'right',
}
const RESULT_OF: Record<SwipeDirection, FlashcardResult> = {
  left: 'WRONG',
  down: 'ALMOST',
  right: 'RIGHT',
}

// Confetti over the training when it completes a chapter. They stay here, above
// the exercise and its recap, to go on from one to the other.
export function FlashcardTrainingScreen() {
  const [celebrating, setCelebrating] = useState(false)
  const celebrate = useCallback(() => setCelebrating(true), [])
  return (
    <>
      <FlashcardTraining onChapterLearned={celebrate} />
      {celebrating && <ConfettiExplosion onEnd={() => setCelebrating(false)} />}
    </>
  )
}

// A round of flashcards, like FlashcardTrainingScreen.kt: write the answer,
// turn the card over, judge it with a button, by swiping the card or with the
// left, down and right arrow keys. The space bar turns the card too, outside
// the answer field. An exact answer only gets "Oui", an empty
// one only "Non". Before turning the card, the (i) button shows the hint (a
// right answer is then blue, "avec l'indice") and a switch adds the answer
// template at the end of the answer, for good. Once turned, a click on the
// card or its button shows the question again, and the card is judged from
// either side. Above the card, a bar has one piece per card of the round, in
// the color of its result, or of its last one, lighter, while it is still to
// do; the question side says it too. Two arrows go back to the cards already judged,
// shown as they were left, to read them again or change their verdict. At the
// end, the recap and "Refaire les ratées".
function FlashcardTraining({ onChapterLearned }: { readonly onChapterLearned: () => void }) {
  const user = useCurrentUser()
  const [params] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()
  const ids = (params.get('ids') ?? '').split(',').filter((it) => it !== '')
  const index = Math.min(
    Math.max(Number(params.get('i') ?? 0) || 0, 0),
    Math.max(ids.length - 1, 0),
  )
  const from = (location.state as ExerciseState | null)?.from ?? Routes.home
  const idsParam = params.get('ids') ?? ''
  const goTo = useCallback(
    (roundIds: readonly string[], position: number) =>
      void navigate(flashcardTrainingPath(roundIds, position), {
        replace: true,
        state: location.state,
      }),
    [navigate, location.state],
  )
  const onShow = useCallback(
    (position: number) => goTo(idsParam.split(','), position),
    [goTo, idsParam],
  )
  const vm = useFlashcardTrainingViewModel(user.id, ids, index, onShow, onChapterLearned)
  const [editing, setEditing] = useState(false)
  const finish = () => void navigate(from)

  // Right is worth HINT once the hint was shown
  const shown = (result: FlashcardResult): FlashcardResult =>
    result === 'RIGHT' ? vm.rightResult : result
  const choices: FlashcardResult[] = (
    vm.exact
      ? (['RIGHT'] as const)
      : vm.answer.trim() === ''
        ? (['WRONG'] as const)
        : (['WRONG', 'ALMOST', 'RIGHT'] as const)
  ).map(shown)
  const swipeTo =
    vm.checked && vm.leaving === null
      ? (direction: SwipeDirection) => vm.judge(RESULT_OF[direction])
      : undefined
  useArrowSwipe(
    choices.map((result) => LEAVE[result]),
    swipeTo,
  )
  // To the answer, then to the question and back during the correction
  useSpaceToTurn(vm.showRecap ? undefined : vm.checked ? vm.turn : vm.validate)

  if (vm.showRecap) {
    const right = vm.outcomes.filter((it) => it.result === 'RIGHT').length
    const withHint = vm.outcomes.filter((it) => it.result === 'HINT').length
    return (
      <>
        <TopBar title="Récapitulatif" backTo={from} />
        <main className={styles.content}>
          <p className={styles.score}>
            Vrai : {right} sur {vm.outcomes.length}
            {withHint > 0 && ` · avec l’indice : ${withHint}`}
          </p>
          <ul className={styles.recapList}>
            {vm.outcomes.map((outcome, position) => (
              <li key={position} className={styles.recapItem}>
                <ResultBadge
                  result={outcome.result}
                  label={RESULT_LABELS[outcome.result]}
                  size={24}
                />
                <MarkdownText markdown={outcome.question} className={styles.recapText} />
              </li>
            ))}
          </ul>
          {vm.missedIds.length > 0 && (
            <Button
              variant="outlined"
              fullWidth
              onClick={() => {
                vm.restart()
                goTo(shuffled(vm.missedIds, Math.random), 0)
              }}
            >
              Refaire les ratées ({vm.missedIds.length})
            </Button>
          )}
          <Button variant="text" fullWidth onClick={vm.goBack}>
            Revenir à la dernière carte
          </Button>
          <Button fullWidth onClick={finish}>
            Terminer
          </Button>
        </main>
      </>
    )
  }
  if (vm.loading) return <TopBar title="" backTo={from} />
  const flashcard = vm.flashcard
  if (!flashcard) {
    return (
      <>
        <TopBar title="Flashcards" backTo={from} />
        <p className={styles.notFound}>Cette flashcard n’existe plus.</p>
      </>
    )
  }

  return (
    <>
      <TopBar
        title="Flashcards"
        backTo={from}
        actions={
          vm.checked &&
          vm.leaving === null && (
            <Button variant="text" onClick={() => setEditing(true)}>
              Modifier
            </Button>
          )
        }
      />
      <div className={styles.page}>
        <main className={styles.content}>
          {vm.total > 1 && (
            <div className={styles.round}>
              <RoundProgress steps={vm.steps} current={index} />
              {/* The arrows never take the focus of a click: a key pressed next is for the card */}
              <nav
                className={styles.neighbors}
                aria-label="Cartes de la série"
                onMouseDown={(event) => event.preventDefault()}
              >
                <IconButton
                  icon="chevronLeft"
                  label="Carte précédente"
                  disabled={!vm.canGoBack}
                  onClick={vm.goBack}
                />
                <p className={styles.place}>
                  <span>
                    Carte {vm.position} sur {vm.total}
                  </span>
                  <span>{remainingLabel(vm.remaining)}</span>
                </p>
                <IconButton
                  icon="chevron"
                  label={vm.position < vm.total ? 'Carte suivante' : 'Récapitulatif'}
                  disabled={!vm.canGoForward}
                  onClick={vm.goForward}
                />
              </nav>
            </div>
          )}
          <BigFlashcard
            key={`${index}-${flashcard.id}`}
            flipped={vm.checked && !vm.questionShown}
            leaving={vm.leaving ? LEAVE[vm.leaving] : null}
            glow={
              vm.checked
                ? RESULT_COLORS[vm.result ?? (vm.exact ? vm.rightResult : 'WRONG')]
                : undefined
            }
            edge={vm.previous ? RESULT_COLORS[vm.previous] : undefined}
            swipeColors={
              vm.checked
                ? Object.fromEntries(
                    choices.map((result) => [LEAVE[result], RESULT_COLORS[result]]),
                  )
                : undefined
            }
            onSwipe={swipeTo}
            onPress={vm.turn}
            corner={
              vm.checked && (
                <IconButton
                  icon="flip"
                  label={vm.questionShown ? 'Revoir la réponse' : 'Revoir la question'}
                  onClick={vm.turn}
                />
              )
            }
            front={
              <>
                <div className={styles.sideRow}>
                  <span className={styles.side}>Question</span>
                  {vm.canShowHint && !vm.hintShown && (
                    <IconButton
                      icon="info"
                      label="Afficher l’indice"
                      className={styles.hintButton}
                      onClick={vm.showHint}
                    />
                  )}
                </div>
                {vm.previous && (
                  <p className={styles.lastTime}>
                    <span aria-hidden="true" className={styles.lastTimeMark}>
                      <ResultBadge
                        result={vm.previous}
                        label={RESULT_LABELS[vm.previous]}
                        size={18}
                      />
                    </span>
                    La dernière fois : {RESULT_LABELS[vm.previous].toLowerCase()}
                  </p>
                )}
                <MarkdownText markdown={flashcard.question} className={styles.cardMarkdown} />
                {vm.hintShown && (
                  <aside className={styles.hintBox} aria-label="Indice">
                    <span className={styles.hintTitle}>Indice</span>
                    <MarkdownText markdown={flashcard.hint} />
                  </aside>
                )}
                <div className={styles.narrowOnly}>
                  <ImageGallery images={flashcard.images} small />
                </div>
                <AnswerField value={vm.answer} disabled={vm.checked} onChange={vm.setAnswer} />
                {flashcard.answerTemplate !== '' && (
                  <label className={styles.templateSwitch}>
                    <span>Ajouter le modèle de réponse</span>
                    <input
                      type="checkbox"
                      role="switch"
                      checked={vm.templateAdded}
                      disabled={!vm.canAddTemplate}
                      onChange={(event) => {
                        if (event.target.checked) vm.addTemplate()
                      }}
                    />
                  </label>
                )}
              </>
            }
            back={
              <>
                <span className={styles.side}>Réponse</span>
                <MarkdownText markdown={flashcard.answer} className={styles.cardMarkdown} />
                <p className={styles.mine}>
                  Ma réponse : {vm.answer.trim() === '' ? '—' : vm.answer}
                </p>
              </>
            }
          />
          {!vm.checked ? (
            <>
              <Button fullWidth onClick={vm.validate}>
                Retourner la carte
              </Button>
              <p className={`${styles.swipeHint} ${styles.keyboardOnly}`}>
                La barre d’espace retourne aussi la carte, hors de la zone de réponse.
              </p>
            </>
          ) : (
            <section className={styles.judge} aria-label="Ton verdict">
              {vm.result !== null && vm.leaving === null && choices.length === 1 && (
                <h2>Ton verdict : {RESULT_LABELS[vm.result]}.</h2>
              )}
              {!vm.exact && vm.answer.trim() !== '' && (
                <>
                  <h2>
                    {vm.result !== null && vm.leaving === null
                      ? `Ton verdict : ${RESULT_LABELS[vm.result]}. Tu peux le changer.`
                      : 'Pas tout à fait la réponse attendue. Tu la connaissais ?'}
                  </h2>
                  <p className={styles.swipeHint}>
                    Tu peux aussi glisser la carte
                    <span className={styles.keyboardOnly}> ou utiliser les flèches du clavier</span>
                    {' : '}à gauche pour non, en bas pour un peu, à droite pour oui.
                  </p>
                </>
              )}
              <div className={styles.judgeButtons}>
                {choices.map((result) => (
                  <button
                    key={result}
                    type="button"
                    className={styles.judgeButton}
                    style={{ background: RESULT_COLORS[result] }}
                    aria-pressed={vm.result === null ? undefined : vm.result === result}
                    disabled={vm.leaving !== null}
                    onClick={() => vm.judge(result)}
                  >
                    {JUDGE_LABELS[result]}
                  </button>
                ))}
              </div>
            </section>
          )}
        </main>
        <ImageAside images={flashcard.images} />
      </div>
      {editing && (
        <EditFlashcardDialog
          flashcard={flashcard}
          imageEditing={{ original: flashcard.images, quota: vm.imageQuota }}
          onConfirm={async (draft, images) => {
            const outcome = await vm.editFlashcard(draft, images)
            if (outcome.status === 'SAVED') setEditing(false)
            return outcome
          }}
          onDismiss={() => setEditing(false)}
        />
      )}
    </>
  )
}
