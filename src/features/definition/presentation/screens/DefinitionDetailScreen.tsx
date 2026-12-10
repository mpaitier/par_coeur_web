import {
  useVisibilityActions,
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
import { ActionsMenu } from '../../../../shared/components/ActionsMenu'
import { Button } from '../../../../shared/components/Button'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { TopBar } from '../../../../shared/components/TopBar'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { isLearned } from '../../../learning/domain/entities/LearningLevel'
import {
  lastPracticeLabel,
  levelLabel,
} from '../../../learning/presentation/components/levelLabels'
import { LevelTimeline } from '../../../learning/presentation/components/LevelTimeline'
import { lastPracticedAt } from '../../domain/usecases/DefinitionUseCases'
import { DefinitionFields } from '../components/DefinitionFields'
import { HiddenDefinition } from '../components/HiddenDefinition'
import { useDefinitionDetailViewModel } from '../viewmodels/useDefinitionDetailViewModel'
import styles from './DefinitionDetailScreen.module.css'

interface Draft {
  readonly term: string
  readonly content: string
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
  const canSave = draft !== null && draft.term.trim() !== '' && draft.content.trim() !== ''

  return (
    <>
      <TopBar
        title={draft ? 'Modifier la définition' : definition.term}
        backTo={backTo}
        actions={
          draft === null && (
            <>
              <Button
                variant="text"
                onClick={() => setDraft({ term: definition.term, content: definition.content })}
              >
                Modifier
              </Button>
              <ActionsMenu
                label="Plus d’actions"
                actions={[
                  {
                    label: visibilityActionLabel(definition.isPublic),
                    onSelect: () => visibility.setDefinition(definition.id, !definition.isPublic),
                  },
                  { label: 'Supprimer', onSelect: () => setDeleting(true) },
                ]}
              />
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
              void vm.update(draft.term, draft.content).then((saved) => {
                if (saved) setDraft(null)
              })
            }}
          >
            <DefinitionFields
              term={draft.term}
              content={draft.content}
              onTermChange={(term) => setDraft((d) => d && { ...d, term })}
              onContentChange={(content) => setDraft((d) => d && { ...d, content })}
            />
            <div className={styles.actions}>
              <Button variant="text" onClick={() => setDraft(null)}>
                Annuler
              </Button>
              <Button type="submit" disabled={!canSave}>
                Enregistrer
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
            <section className={styles.level} aria-label="Apprentissage">
              <LevelTimeline level={definition.level} />
              <p className={styles.levelLabel}>{levelLabel(definition.level)}</p>
              <p className={styles.practice}>{lastPracticeLabel(lastPracticedAt(definition))}</p>
            </section>
            <Button
              fullWidth
              onClick={() => {
                const exerciseState: ExerciseState = { from: location.pathname }
                void navigate(exercisePath([definition.id]), { state: exerciseState })
              }}
            >
              {isLearned(definition.level) ? 'S’entraîner' : 'Passer au niveau suivant'}
            </Button>
            <VisibilityLabel isShared={definition.isShared} isPublic={definition.isPublic} />
          </>
        )}
      </main>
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
