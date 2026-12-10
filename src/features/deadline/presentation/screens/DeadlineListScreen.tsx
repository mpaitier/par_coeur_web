import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { toHexColor } from '../../../../core/utils/color'
import { addDays } from '../../../../core/utils/dates'
import { coursePath, Routes } from '../../../../navigation/routes'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { Fab } from '../../../../shared/components/Fab'
import { FabStack } from '../../../../shared/components/FabStack'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { DEFAULT_DAYS_AHEAD } from '../../domain/entities/Deadline'
import { DeadlineCard } from '../components/DeadlineCard'
import { DeadlineDialog } from '../components/DeadlineDialog'
import { useDeadlineListViewModel } from '../viewmodels/useDeadlineListViewModel'
import styles from './DeadlineScreens.module.css'

type DialogState =
  | { readonly kind: 'add' }
  | { readonly kind: 'edit'; readonly id: string }
  | { readonly kind: 'delete'; readonly id: string }

// Every deadline of a course, past ones included, like DeadlineListScreen.kt
export function DeadlineListScreen() {
  const user = useCurrentUser()
  const { courseId = '' } = useParams()
  const vm = useDeadlineListViewModel(user.id, courseId)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const { state } = vm

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND') return <Navigate to={Routes.home} replace />

  const target =
    dialog && dialog.kind !== 'add' ? state.deadlines.find((it) => it.id === dialog.id) : undefined
  return (
    <>
      <TopBar
        title={`Échéances · ${state.course.name}`}
        backTo={coursePath(state.course.id)}
        accentColor={toHexColor(state.course.color)}
      />
      <main className={styles.content}>
        {state.deadlines.length === 0 && (
          <p className={styles.empty}>Aucune échéance pour ce cours.</p>
        )}
        {state.deadlines.map((deadline) => (
          <DeadlineCard
            key={deadline.id}
            deadline={deadline}
            chapterTitles={state.chapters
              .filter((it) => deadline.chapterIds.includes(it.id))
              .map((it) => it.label)}
            today={vm.today}
            onEdit={() => setDialog({ kind: 'edit', id: deadline.id })}
            onDelete={() => setDialog({ kind: 'delete', id: deadline.id })}
          />
        ))}
      </main>
      <FabStack>
        <Fab label="Nouvelle échéance" onClick={() => setDialog({ kind: 'add' })} />
      </FabStack>
      {dialog?.kind === 'add' && (
        <DeadlineDialog
          title="Nouvelle échéance"
          confirmLabel="Créer"
          chapters={state.chapters}
          initial={{ date: addDays(vm.today, DEFAULT_DAYS_AHEAD) }}
          onConfirm={(form) => {
            setDialog(null)
            vm.addDeadline(form)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'edit' && target && (
        <DeadlineDialog
          title="Modifier l’échéance"
          confirmLabel="Enregistrer"
          chapters={state.chapters}
          initial={target}
          onConfirm={(form) => {
            setDialog(null)
            vm.updateDeadline(target.id, form)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && target && (
        <ConfirmDialog
          title="Supprimer cette échéance ?"
          message={`L’échéance « ${target.title} » sera supprimée.`}
          onConfirm={() => {
            setDialog(null)
            vm.deleteDeadline(target.id)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
    </>
  )
}
