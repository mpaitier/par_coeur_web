import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { toHexColor } from '../../../../core/utils/color'
import {
  chapterImportPath,
  coursePath,
  exercisePath,
  flashcardTrainingPath,
  Routes,
  type ExerciseState,
} from '../../../../navigation/routes'
import { Button } from '../../../../shared/components/Button'
import { FloatingFab } from '../../../../shared/components/FloatingFab'
import { Icon } from '../../../../shared/components/Icon'
import { IconButton } from '../../../../shared/components/IconButton'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { chapterTitle } from '../../../chapter/domain/usecases/ChapterOrder'
import { FlashcardGridCard } from '../../../flashcard/presentation/components/FlashcardGridCard'
import { FlashcardSortMenu } from '../../../flashcard/presentation/components/FlashcardSortMenu'
import { NewFlashcardDialog } from '../../../flashcard/presentation/components/NewFlashcardDialog'
import { ExerciseDialog } from '../../../learning/presentation/components/ExerciseDialog'
import { TermExportDialog } from '../../../transfer/presentation/components/TermExportDialog'
import { DefinitionCard } from '../components/DefinitionCard'
import { NewDefinitionDialog } from '../components/NewDefinitionDialog'
import { ResetChapterDialogs } from '../components/ResetChapterDialogs'
import { hasProgress } from '../../domain/usecases/DefinitionUseCases'
import { useDefinitionListViewModel } from '../viewmodels/useDefinitionListViewModel'
import styles from './DefinitionListScreen.module.css'

type Tab = 'definitions' | 'flashcards'

// A chapter and its two tabs, definitions and flashcards in a grid of fixed
// size cards, like DefinitionListScreen.kt. The tab is in the address, so the
// back arrow of a flashcard comes back to it.
export function DefinitionListScreen() {
  const user = useCurrentUser()
  const { chapterId = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const tab: Tab = params.get('tab') === 'flashcards' ? 'flashcards' : 'definitions'
  const vm = useDefinitionListViewModel(user.id, chapterId)
  const [creating, setCreating] = useState(false)
  const [exercising, setExercising] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [resetting, setResetting] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { state } = vm

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND') return <Navigate to={Routes.home} replace />

  const exerciseState: ExerciseState = { from: location.pathname + location.search }
  const hasItems = state.definitions.length > 0 || state.flashcards.length > 0
  return (
    <>
      <TopBar
        title={chapterTitle(state.chapter, state.number)}
        backTo={coursePath(state.course.id)}
        accentColor={toHexColor(state.course.color)}
        actions={
          <>
            {/* Sorting is offered on the flashcards tab, once there is something to sort */}
            {tab === 'flashcards' && state.flashcards.length > 1 && (
              <FlashcardSortMenu sort={state.flashcardSort} onSelect={vm.selectFlashcardSort} />
            )}
            <IconButton
              icon="download"
              label="Importer une liste"
              onClick={() => void navigate(chapterImportPath(chapterId, tab === 'flashcards'))}
            />
            <IconButton
              icon="upload"
              label="Exporter le chapitre"
              onClick={() => setExporting(true)}
            />
          </>
        }
      />
      <div className={styles.tabs} role="tablist" aria-label="Contenu du chapitre">
        {(['definitions', 'flashcards'] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            className={styles.tab}
            aria-selected={tab === value}
            onClick={() =>
              setParams(value === 'flashcards' ? { tab: value } : {}, { replace: true })
            }
          >
            {value === 'definitions' ? 'Définitions' : 'Flashcards'}
          </button>
        ))}
      </div>
      {tab === 'definitions' ? (
        <main className={styles.content} role="tabpanel" aria-label="Définitions">
          {state.definitions.length === 0 && (
            <p className={styles.empty}>Aucune définition dans ce chapitre.</p>
          )}
          {/* Nothing to reset while no definition is started */}
          {state.definitions.some(hasProgress) && (
            <Button variant="text" className={styles.reset} onClick={() => setResetting(true)}>
              <Icon name="replay" size={18} />
              Réinitialiser le chapitre
            </Button>
          )}
          <div className={styles.columns}>
            {state.definitions.map((definition) => (
              <DefinitionCard key={definition.id} definition={definition} />
            ))}
          </div>
        </main>
      ) : (
        <main className={styles.content} role="tabpanel" aria-label="Flashcards">
          {state.flashcards.length === 0 ? (
            <p className={styles.empty}>Aucune flashcard dans ce chapitre.</p>
          ) : (
            <div className={styles.grid}>
              {state.flashcards.map((flashcard) => (
                <FlashcardGridCard key={flashcard.id} flashcard={flashcard} />
              ))}
            </div>
          )}
        </main>
      )}
      {hasItems && (
        <FloatingFab
          id="exercise"
          label="Exercice"
          icon="puzzle"
          variant="secondary"
          onClick={() => setExercising(true)}
        />
      )}
      <FloatingFab
        id="add"
        label={tab === 'definitions' ? 'Nouvelle définition' : 'Nouvelle flashcard'}
        onClick={() => setCreating(true)}
      />
      {resetting && (
        <ResetChapterDialogs
          chapterTitle={state.chapter.title}
          onConfirm={() => {
            setResetting(false)
            void vm.resetDefinitions()
          }}
          onDismiss={() => setResetting(false)}
        />
      )}
      {exporting && (
        <TermExportDialog
          target={{ kind: 'chapter', chapterId }}
          initialKind={tab === 'flashcards' ? 'FLASHCARDS' : 'DEFINITIONS'}
          onDismiss={() => setExporting(false)}
        />
      )}
      {exercising && (
        <ExerciseDialog
          definitions={state.definitions}
          flashcards={state.flashcards}
          initialTab={tab === 'flashcards' ? 'flashcards' : 'cloze'}
          onStart={(ids) => void navigate(exercisePath(ids), { state: exerciseState })}
          onStartFlashcards={(ids) =>
            void navigate(flashcardTrainingPath(ids), { state: exerciseState })
          }
          onDismiss={() => setExercising(false)}
        />
      )}
      {creating && tab === 'definitions' && (
        <NewDefinitionDialog
          onAdd={vm.addDefinition}
          imageQuota={vm.imageQuota}
          onDismiss={() => setCreating(false)}
        />
      )}
      {creating && tab === 'flashcards' && (
        <NewFlashcardDialog
          onAdd={vm.addFlashcard}
          imageQuota={vm.imageQuota}
          onDismiss={() => setCreating(false)}
        />
      )}
    </>
  )
}
