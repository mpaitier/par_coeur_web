import {
  useVisibilityActions,
  visibilityActionIcon,
  visibilityActionLabel,
} from '../../../library/presentation/viewmodels/useVisibilityActions'
import { useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import {
  chapterPath,
  exercisePath,
  Routes,
  type ExerciseState,
} from '../../../../navigation/routes'
import { IconButton } from '../../../../shared/components/IconButton'
import { Button } from '../../../../shared/components/Button'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { ConfirmResetDialog } from '../../../../shared/components/ResetDialogs'
import { TopBar } from '../../../../shared/components/TopBar'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { isLearned } from '../../../learning/domain/entities/LearningLevel'
import {
  lastPracticeLabel,
  levelLabel,
} from '../../../learning/presentation/components/levelLabels'
import { LevelTimeline } from '../../../learning/presentation/components/LevelTimeline'
import type { ImageError, ImageInput } from '../../../image/domain/entities/ElementImage'
import { ImageEditor } from '../../../image/presentation/components/ImageEditor'
import { ImageGallery } from '../../../image/presentation/components/ImageGallery'
import { imageErrorMessage } from '../../../image/presentation/components/imageLabels'
import { hasProgress, lastPracticedAt } from '../../domain/usecases/DefinitionUseCases'
import { DefinitionFields } from '../components/DefinitionFields'
import { HiddenDefinition } from '../components/HiddenDefinition'
import { useDefinitionDetailViewModel } from '../viewmodels/useDefinitionDetailViewModel'
import styles from './DefinitionDetailScreen.module.css'

interface Draft {
  readonly term: string
  readonly content: string
  readonly images: readonly ImageInput[]
}

// A definition: hidden content to reveal, level and last practice; edit and
// delete, and the exercise of its next step. Same as DefinitionDetailScreen.kt.
export function DefinitionDetailScreen() {
  const user = useCurrentUser()
  const visibility = useVisibilityActions(user.id)
  const { definitionId = '' } = useParams()
  const vm = useDefinitionDetailViewModel(user.id, definitionId)
  const navigate = useNavigate()
  const location = useLocation()
  const [revealed, setRevealed] = useState(false)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<ImageError | null>(null)
  const { state } = vm

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND') {
    return (
      <>
        <TopBar title="" backTo={Routes.home} />
        <p className={styles.notFound}>Cette définition n’existe plus.</p>
      </>
    )
  }

  const { definition } = state
  const backTo = chapterPath(definition.chapterId)
  const canSave =
    draft !== null && !saving && draft.term.trim() !== '' && draft.content.trim() !== ''
  const sending = saving && draft !== null && draft.images.some((it) => it.kind === 'file')

  return (
    <>
      <TopBar
        title={draft ? 'Modifier la définition' : definition.term}
        backTo={backTo}
        actions={
          draft === null && (
            <>
              <IconButton
                icon="edit"
                label="Modifier"
                onClick={() => {
                  setSaveError(null)
                  setDraft({
                    term: definition.term,
                    content: definition.content,
                    images: definition.images.map((image) => ({ kind: 'existing', image })),
                  })
                }}
              />
              <IconButton
                icon={visibilityActionIcon(definition.isPublic)}
                label={visibilityActionLabel(definition.isPublic)}
                onClick={() => visibility.setDefinition(definition.id, !definition.isPublic)}
              />
              <IconButton icon="delete" label="Supprimer" onClick={() => setDeleting(true)} />
            </>
          )
        }
      />
      <main className={styles.content}>
        {draft ? (
          <form
            className={styles.form}
            onSubmit={(event) => {
              event.preventDefault()
              if (!canSave) return
              setSaving(true)
              setSaveError(null)
              void vm.update(draft.term, draft.content, draft.images).then((outcome) => {
                setSaving(false)
                if (outcome.status === 'SAVED') setDraft(null)
                if (outcome.status === 'FAILED') setSaveError(outcome.error)
              })
            }}
          >
            <DefinitionFields
              term={draft.term}
              content={draft.content}
              onTermChange={(term) => setDraft((d) => d && { ...d, term })}
              onContentChange={(content) => setDraft((d) => d && { ...d, content })}
            />
            <ImageEditor
              images={draft.images}
              onChange={(images) => {
                setDraft((d) => d && { ...d, images })
                setSaveError(null)
              }}
              quota={vm.imageQuota}
              original={definition.images}
              disabled={saving}
            />
            {saveError && (
              <p className={styles.error} role="alert">
                {imageErrorMessage(saveError)}
              </p>
            )}
            <div className={styles.actions}>
              <Button variant="text" disabled={saving} onClick={() => setDraft(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={!canSave}>
                {sending ? 'Envoi des images…' : 'Enregistrer'}
              </Button>
            </div>
          </form>
        ) : (
          <>
            <HiddenDefinition
              content={definition.content}
              revealed={revealed}
              onToggle={() => setRevealed((value) => !value)}
            />
            <ImageGallery images={definition.images} />
            <section className={styles.level} aria-label="Apprentissage">
              <LevelTimeline level={definition.level} stretch />
              <p className={styles.levelLabel}>{levelLabel(definition.level)}</p>
              <p className={styles.practice}>{lastPracticeLabel(lastPracticedAt(definition))}</p>
            </section>
            <div className={styles.practiceRow}>
              <Button
                className={styles.practiceButton}
                onClick={() => {
                  const exerciseState: ExerciseState = { from: location.pathname }
                  void navigate(exercisePath([definition.id]), { state: exerciseState })
                }}
              >
                {isLearned(definition.level) ? 'S’entraîner' : 'Passer au niveau suivant'}
              </Button>
              {hasProgress(definition) && (
                <IconButton
                  icon="replay"
                  label="Réinitialiser l’apprentissage"
                  className={styles.resetButton}
                  onClick={() => setResetting(true)}
                />
              )}
            </div>
            <VisibilityLabel isShared={definition.isShared} isPublic={definition.isPublic} />
          </>
        )}
      </main>
      {resetting && (
        <ConfirmResetDialog
          title="Réinitialiser l’apprentissage ?"
          message={`« ${definition.term} » repassera à « Pas commencée » et ses révisions seront effacées. Pour confirmer, maintenir le bouton 2 secondes.`}
          onConfirm={() => {
            setResetting(false)
            void vm.resetLearning()
          }}
          onDismiss={() => setResetting(false)}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Supprimer cette définition ?"
          message={`La définition de « ${definition.term} » sera supprimée.`}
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
