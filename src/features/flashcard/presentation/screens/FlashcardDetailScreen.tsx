import {
  useVisibilityActions,
  visibilityActionIcon,
  visibilityActionLabel,
} from '../../../library/presentation/viewmodels/useVisibilityActions'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import {
  chapterTabPath,
  flashcardPath,
  flashcardTrainingPath,
  Routes,
  type ExerciseState,
} from '../../../../navigation/routes'
import { Button } from '../../../../shared/components/Button'
import { IconButton } from '../../../../shared/components/IconButton'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { MarkdownText } from '../../../../shared/components/markdown/MarkdownText'
import { TopBar } from '../../../../shared/components/TopBar'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { lastPracticeLabel } from '../../../learning/presentation/components/levelLabels'
import { ImageAside } from '../../../image/presentation/components/ImageAside'
import { ImageGallery } from '../../../image/presentation/components/ImageGallery'
import { lastReviewedAt, recentResults } from '../../domain/entities/Flashcard'
import { plainQuestion, type FlashcardNeighbors } from '../../domain/usecases/FlashcardUseCases'
import { BigFlashcard } from '../components/BigFlashcard'
import { EditFlashcardDialog } from '../components/EditFlashcardDialog'
import { FlashcardHistory } from '../components/FlashcardHistory'
import { useSpaceToTurn } from '../components/useSpaceToTurn'
import { useSwipeToFlip } from '../components/useSwipeToFlip'
import { useFlashcardDetailViewModel } from '../viewmodels/useFlashcardDetailViewModel'
import styles from './FlashcardScreens.module.css'

// Time on the question side without a touch or a key before the swipe hint
const IDLE_MILLIS = 12_000

// A flashcard in full size, its history, edit and delete. Same as
// FlashcardDetailScreen.kt: a click, a swipe sideways or the space bar turns it, a line above
// the card says so and keeps its place, so the card never moves. Left alone on
// the question side, the line says to swipe and the card starts to turn, then
// lies back, again and again. Arrows open the flashcard before or after, in
// the order of the chapter; each one starts on its question.
export function FlashcardDetailScreen() {
  const { flashcardId = '' } = useParams()
  return <FlashcardDetail key={flashcardId} flashcardId={flashcardId} />
}

function FlashcardDetail({ flashcardId }: { readonly flashcardId: string }) {
  const user = useCurrentUser()
  const visibility = useVisibilityActions(user.id)
  const vm = useFlashcardDetailViewModel(user.id, flashcardId)
  const navigate = useNavigate()
  const location = useLocation()
  const [flipped, setFlipped] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const flip = () => setFlipped((value) => !value)
  const swipe = useSwipeToFlip(flip)
  useSpaceToTurn(flip)
  // Each touch or key starts the wait before the swipe hint again; the hint
  // shows once the wait of the current moment is over
  const [touches, setTouches] = useState(0)
  const moment = `${flipped}-${touches}`
  const [idleMoment, setIdleMoment] = useState<string | null>(null)
  const idle = !flipped && idleMoment === moment
  const { state } = vm

  useEffect(() => {
    if (flipped) return undefined
    const timer = setTimeout(() => setIdleMoment(moment), IDLE_MILLIS)
    return () => clearTimeout(timer)
  }, [flipped, moment])

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND') {
    return (
      <>
        <TopBar title="" backTo={Routes.home} />
        <p className={styles.notFound}>Cette flashcard n’existe plus.</p>
      </>
    )
  }

  const { flashcard } = state
  const backTo = chapterTabPath(flashcard.chapterId, 'flashcards')
  return (
    <>
      <TopBar
        title="Flashcard"
        backTo={backTo}
        actions={
          <>
            <IconButton icon="edit" label="Modifier" onClick={() => setEditing(true)} />
            <IconButton
              icon={visibilityActionIcon(flashcard.isPublic)}
              label={visibilityActionLabel(flashcard.isPublic)}
              onClick={() => visibility.setFlashcard(flashcard.id, !flashcard.isPublic)}
            />
            <IconButton icon="delete" label="Supprimer" onClick={() => setDeleting(true)} />
          </>
        }
      />
      <div className={styles.page}>
        <main
          className={styles.content}
          onPointerDown={() => setTouches((value) => value + 1)}
          onKeyDown={() => setTouches((value) => value + 1)}
        >
          <p className={styles.tip} aria-live="polite">
            {flipped
              ? 'Cliquer sur la carte pour la masquer'
              : idle
                ? 'Glisser la carte pour la retourner'
                : ''}
          </p>
          <div className={styles.cardWrap}>
            <button
              type="button"
              className={`${styles.cardButton} ${styles.swipeToFlip}`}
              aria-label={
                flipped
                  ? 'Cliquer sur la carte pour la masquer'
                  : 'Cliquer sur la carte pour afficher la réponse'
              }
              onClick={() => {
                if (swipe.acceptClick()) flip()
              }}
              {...swipe.handlers}
            >
              <BigFlashcard
                flipped={flipped}
                peek={swipe.peek}
                hinting={idle}
                front={
                  <>
                    <span className={styles.side}>Question</span>
                    <MarkdownText
                      markdown={flashcard.question}
                      className={styles.cardMarkdown}
                      links={false}
                    />
                  </>
                }
                back={
                  <>
                    <span className={styles.side}>Réponse</span>
                    {/* Inside the card button: the links only show their text */}
                    <MarkdownText
                      markdown={flashcard.answer}
                      className={styles.cardMarkdown}
                      links={false}
                    />
                  </>
                }
              />
            </button>
            <IconButton
              icon="flip"
              label={flipped ? 'Revenir à la question' : 'Retourner la carte'}
              className={styles.cardFlip}
              onClick={flip}
            />
          </div>
          {/* The images of the question, under the card: the card itself is a button */}
          <div className={styles.narrowOnly}>
            <ImageGallery images={flashcard.images} />
          </div>
          <section className={styles.detailHistory} aria-label="Historique">
            <FlashcardHistory results={recentResults(flashcard)} stretch />
            <span className={styles.meta}>{lastPracticeLabel(lastReviewedAt(flashcard))}</span>
          </section>
          {state.neighbors && state.neighbors.total > 1 && (
            <NeighborArrows
              neighbors={state.neighbors}
              onShow={(id) => void navigate(flashcardPath(id), { replace: true })}
            />
          )}
          <Button
            className={styles.practiceButton}
            onClick={() => {
              const exerciseState: ExerciseState = { from: location.pathname }
              void navigate(flashcardTrainingPath([flashcard.id]), { state: exerciseState })
            }}
          >
            S’exercer
          </Button>
          <VisibilityLabel isShared={flashcard.isShared} isPublic={flashcard.isPublic} />
        </main>
        <ImageAside images={flashcard.images} />
      </div>
      {editing && (
        <EditFlashcardDialog
          flashcard={flashcard}
          imageEditing={{ original: flashcard.images, quota: vm.imageQuota }}
          onConfirm={async (draft, images) => {
            const outcome = await vm.update(draft, images ?? [])
            if (outcome.status === 'SAVED') setEditing(false)
            return outcome
          }}
          onDismiss={() => setEditing(false)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Supprimer cette flashcard ?"
          message={`La flashcard « ${plainQuestion(flashcard)} » sera supprimée.`}
          onConfirm={() => {
            setDeleting(false)
            void vm.delete().then(() => navigate(backTo, { replace: true }))
          }}
          onDismiss={() => setDeleting(false)}
        />
      )}
    </>
  )
}

// The flashcard before and after this one, and its place among those of the chapter
function NeighborArrows({
  neighbors,
  onShow,
}: {
  readonly neighbors: FlashcardNeighbors
  readonly onShow: (flashcardId: string) => void
}) {
  const { previousId, nextId } = neighbors
  return (
    <nav className={styles.neighbors} aria-label="Autres flashcards du chapitre">
      <IconButton
        icon="chevronLeft"
        label="Flashcard précédente"
        disabled={previousId === null}
        onClick={() => {
          if (previousId !== null) onShow(previousId)
        }}
      />
      <span>
        {neighbors.position} / {neighbors.total}
      </span>
      <IconButton
        icon="chevron"
        label="Flashcard suivante"
        disabled={nextId === null}
        onClick={() => {
          if (nextId !== null) onShow(nextId)
        }}
      />
    </nav>
  )
}
