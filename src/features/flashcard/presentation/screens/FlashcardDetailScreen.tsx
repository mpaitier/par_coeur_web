import {
  useVisibilityActions,
  visibilityActionIcon,
  visibilityActionLabel,
} from '../../../library/presentation/viewmodels/useVisibilityActions'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import {
  chapterTabPath,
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
import { ImageGallery } from '../../../image/presentation/components/ImageGallery'
import { lastReviewedAt, recentResults } from '../../domain/entities/Flashcard'
import { plainQuestion } from '../../domain/usecases/FlashcardUseCases'
import { BigFlashcard } from '../components/BigFlashcard'
import { EditFlashcardDialog } from '../components/EditFlashcardDialog'
import { FlashcardHistory } from '../components/FlashcardHistory'
import { useFlashcardDetailViewModel } from '../viewmodels/useFlashcardDetailViewModel'
import styles from './FlashcardScreens.module.css'

// A flashcard in full size: click to turn it over, its history, edit and
// delete. Same as FlashcardDetailScreen.kt.
export function FlashcardDetailScreen() {
  const user = useCurrentUser()
  const visibility = useVisibilityActions(user.id)
  const { flashcardId = '' } = useParams()
  const vm = useFlashcardDetailViewModel(user.id, flashcardId)
  const navigate = useNavigate()
  const location = useLocation()
  const [flipped, setFlipped] = useState(false)
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const { state } = vm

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
      <main className={styles.content}>
        <div className={styles.cardWrap}>
          <button
            type="button"
            className={styles.cardButton}
            aria-label={
              flipped
                ? 'Cliquer sur la carte pour la masquer'
                : 'Cliquer sur la carte pour afficher la réponse'
            }
            onClick={() => setFlipped((value) => !value)}
          >
            <BigFlashcard
              flipped={flipped}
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
            onClick={() => setFlipped((value) => !value)}
          />
        </div>
        <p className={styles.hint}>
          {flipped
            ? 'Cliquer sur la carte pour la masquer'
            : 'Cliquer sur la carte pour afficher la réponse'}
        </p>
        {/* The images of the question, under the card: the card itself is a button */}
        <ImageGallery images={flashcard.images} />
        <section className={styles.detailHistory} aria-label="Historique">
          <FlashcardHistory results={recentResults(flashcard)} stretch />
          <span className={styles.meta}>{lastPracticeLabel(lastReviewedAt(flashcard))}</span>
        </section>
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
      {editing && (
        <EditFlashcardDialog
          question={flashcard.question}
          answer={flashcard.answer}
          imageEditing={{ original: flashcard.images, uploadedCount: vm.uploadedImageCount }}
          onConfirm={async (question, answer, images) => {
            const outcome = await vm.update(question, answer, images ?? [])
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
