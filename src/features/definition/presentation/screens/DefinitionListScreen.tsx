import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { toHexColor } from '../../../../core/utils/color'
import { coursePath, exercisePath, Routes, type ExerciseState } from '../../../../navigation/routes'
import { Button } from '../../../../shared/components/Button'
import { Fab } from '../../../../shared/components/Fab'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { chapterTitle } from '../../../chapter/domain/usecases/ChapterOrder'
import { ExerciseDialog } from '../../../learning/presentation/components/ExerciseDialog'
import { DefinitionCard } from '../components/DefinitionCard'
import { NewDefinitionDialog } from '../components/NewDefinitionDialog'
import { useDefinitionListViewModel } from '../viewmodels/useDefinitionListViewModel'
import styles from './DefinitionListScreen.module.css'

// A chapter and its definitions, like DefinitionListScreen.kt. The
// flashcards tab comes with the flashcards.
export function DefinitionListScreen() {
  const user = useCurrentUser()
  const { chapterId = '' } = useParams()
  const vm = useDefinitionListViewModel(user.id, chapterId)
  const [creating, setCreating] = useState(false)
  const [exercising, setExercising] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()
  const { state } = vm

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND') return <Navigate to={Routes.home} replace />

  return (
    <>
      <TopBar
        title={chapterTitle(state.chapter, state.number)}
        backTo={coursePath(state.course.id)}
        accentColor={toHexColor(state.course.color)}
        actions={
          state.definitions.length > 0 && (
            <Button variant="text" onClick={() => setExercising(true)}>
              Exercice
            </Button>
          )
        }
      />
      <main className={styles.content}>
        {state.definitions.length === 0 && (
          <p className={styles.empty}>Aucune définition dans ce chapitre.</p>
        )}
        {state.definitions.map((definition) => (
          <DefinitionCard key={definition.id} definition={definition} />
        ))}
      </main>
      <Fab label="Nouvelle définition" onClick={() => setCreating(true)} />
      {exercising && (
        <ExerciseDialog
          definitions={state.definitions}
          onStart={(ids) => {
            const exerciseState: ExerciseState = { from: location.pathname }
            void navigate(exercisePath(ids), { state: exerciseState })
          }}
          onDismiss={() => setExercising(false)}
        />
      )}
      {creating && (
        <NewDefinitionDialog onAdd={vm.addDefinition} onDismiss={() => setCreating(false)} />
      )}
    </>
  )
}
