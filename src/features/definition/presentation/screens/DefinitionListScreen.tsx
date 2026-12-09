import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { toHexColor } from '../../../../core/utils/color'
import { coursePath, Routes } from '../../../../navigation/routes'
import { Fab } from '../../../../shared/components/Fab'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { chapterTitle } from '../../../chapter/domain/usecases/ChapterOrder'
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
  const { state } = vm

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND') return <Navigate to={Routes.home} replace />

  return (
    <>
      <TopBar
        title={chapterTitle(state.chapter, state.number)}
        backTo={coursePath(state.course.id)}
        accentColor={toHexColor(state.course.color)}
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
      {creating && (
        <NewDefinitionDialog onAdd={vm.addDefinition} onDismiss={() => setCreating(false)} />
      )}
    </>
  )
}
