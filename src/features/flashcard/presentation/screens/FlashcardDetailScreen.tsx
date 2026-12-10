import {
  useVisibilityActions,
  visibilityActionLabel,
} from '../../../library/presentation/viewmodels/useVisibilityActions'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import { chapterTabPath, Routes } from '../../../../navigation/routes'
import { ActionsMenu } from '../../../../shared/components/ActionsMenu'
import { Button } from '../../../../shared/components/Button'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { TopBar } from '../../../../shared/components/TopBar'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { lastPracticeLabel } from '../../../learning/presentation/components/levelLabels'
import { lastReviewedAt, recentResults } from '../../domain/entities/Flashcard'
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
            <Button variant="text" onClick={() => setEditing(true)}>
              Modifier
            </Button>
            <ActionsMenu
              label="Plus d’actions"
              actions={[
                {
                  label: visibilityActionLabel(flashcard.isPublic),
                  onSelect: () => visibility.setFlashcard(flashcard.id, !flashcard.isPublic),
                },
                { label: 'Supprimer', onSelect: () => setDeleting(true) },
              ]}
            />
          </>
        }
      />
      <main className={styles.content}>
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
                <p className={styles.cardText}>{flashcard.question}</p>
              </>
            }
            back={
              <>
                <span className={styles.side}>Réponse</span>
                <p className={styles.cardText}>{flashcard.answer}</p>
              </>
            }
          />
        </button>
        <p className={styles.hint}>
          {flipped
            ? 'Cliquer sur la carte pour la masquer'
            : 'Cliquer sur la carte pour afficher la réponse'}
        </p>
        <section className={styles.history} aria-label="Historique">
          <FlashcardHistory results={recentResults(flashcard)} />
          <span className={styles.meta}>{lastPracticeLabel(lastReviewedAt(flashcard))}</span>
        </section>
        <VisibilityLabel isShared={flashcard.isShared} isPublic={flashcard.isPublic} />
      </main>
      {editing && (
        <EditFlashcardDialog
          question={flashcard.question}
          answer={flashcard.answer}
          onConfirm={(question, answer) => {
            setEditing(false)
            void vm.update(question, answer)
          }}
          onDismiss={() => setEditing(false)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Supprimer cette flashcard ?"
          message={`La flashcard « ${flashcard.question} » sera supprimée.`}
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
