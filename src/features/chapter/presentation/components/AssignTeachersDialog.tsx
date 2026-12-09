import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Checkbox } from '../../../../shared/components/Checkbox'
import { Dialog } from '../../../../shared/components/Dialog'
import type { Teacher } from '../../../course/domain/entities/Course'

interface AssignTeachersDialogProps {
  readonly chapterTitle: string
  // Teachers of the course, to pick from
  readonly teachers: readonly Teacher[]
  readonly selectedIds: readonly string[]
  readonly onConfirm: (teacherIds: string[]) => void
  readonly onManage: () => void
  readonly onDismiss: () => void
}

// Teachers of a chapter, chosen among those of its course, like
// AssignTeachersDialog.kt
export function AssignTeachersDialog({
  chapterTitle,
  teachers,
  selectedIds,
  onConfirm,
  onManage,
  onDismiss,
}: AssignTeachersDialogProps) {
  const [selected, setSelected] = useState(() => new Set(selectedIds))
  const toggle = (id: string, checked: boolean) =>
    setSelected((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })

  return (
    <Dialog
      title={`Profs de « ${chapterTitle} »`}
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button
            variant="text"
            // Kept in the order of the course
            onClick={() => onConfirm(teachers.map((it) => it.id).filter((id) => selected.has(id)))}
          >
            Enregistrer
          </Button>
        </>
      }
    >
      {teachers.length === 0 ? (
        <p style={{ margin: 0 }}>Ce cours n’a pas encore de prof.</p>
      ) : (
        teachers.map((teacher) => (
          <Checkbox
            key={teacher.id}
            label={teacher.name}
            checked={selected.has(teacher.id)}
            onChange={(checked) => toggle(teacher.id, checked)}
          />
        ))
      )}
      <Button variant="text" onClick={onManage}>
        Gérer les profs du cours
      </Button>
    </Dialog>
  )
}
