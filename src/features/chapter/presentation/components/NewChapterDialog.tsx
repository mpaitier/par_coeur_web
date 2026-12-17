import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextField } from '../../../../shared/components/TextField'
import type { Teacher } from '../../../course/domain/entities/Course'
import styles from './NewChapterDialog.module.css'

interface NewChapterDialogProps {
  // Teachers of the course; none to choose when it has none
  readonly teachers: readonly Teacher[]
  readonly onConfirm: (title: string, teacherIds: string[]) => void
  readonly onDismiss: () => void
}

// The title of a new chapter and, when the course has teachers, those of the
// chapter, none at first
export function NewChapterDialog({ teachers, onConfirm, onDismiss }: NewChapterDialogProps) {
  const [title, setTitle] = useState('')
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const canConfirm = title.trim() !== ''
  const confirm = () => {
    // Kept in the order of the course
    if (canConfirm)
      onConfirm(
        title,
        teachers.map((it) => it.id).filter((id) => selected.has(id)),
      )
  }
  const toggle = (id: string, checked: boolean) =>
    setSelected((current) => {
      const next = new Set(current)
      if (checked) next.add(id)
      else next.delete(id)
      return next
    })

  return (
    <Dialog
      title="Nouveau chapitre"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button variant="text" disabled={!canConfirm} onClick={confirm}>
            Créer
          </Button>
        </>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          confirm()
        }}
      >
        <TextField label="Titre du chapitre" value={title} onChange={setTitle} />
      </form>
      {teachers.length > 0 && (
        <fieldset className={styles.teachers}>
          <legend className={styles.legend}>Profs du chapitre</legend>
          {teachers.map((teacher) => (
            <label key={teacher.id} className={styles.teacher}>
              <input
                type="checkbox"
                checked={selected.has(teacher.id)}
                onChange={(event) => toggle(teacher.id, event.target.checked)}
              />
              {teacher.name}
            </label>
          ))}
        </fieldset>
      )}
    </Dialog>
  )
}
