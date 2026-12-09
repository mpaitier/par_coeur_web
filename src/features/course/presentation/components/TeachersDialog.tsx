import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type { Teacher } from '../../domain/entities/Course'
import styles from './TeachersDialog.module.css'

interface TeachersDialogProps {
  readonly teachers: readonly Teacher[]
  readonly onAdd: (name: string) => void
  readonly onRename: (teacherId: string, name: string) => void
  readonly onRemove: (teacherId: string) => void
  readonly onDismiss: () => void
  // Text above the list, after a course creation
  readonly info?: string
}

// Teachers of a course: add, rename, remove. Same as ManageTeachersDialog.kt.
export function TeachersDialog({
  teachers,
  onAdd,
  onRename,
  onRemove,
  onDismiss,
  info,
}: TeachersDialogProps) {
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null)

  const add = () => {
    if (name.trim() === '') return
    onAdd(name)
    setName('')
  }

  return (
    <Dialog
      title="Profs du cours"
      onDismiss={onDismiss}
      actions={
        <Button variant="text" onClick={onDismiss}>
          OK
        </Button>
      }
    >
      {info && <p className={styles.info}>{info}</p>}
      {teachers.length === 0 ? (
        <p className={styles.info}>Aucun prof pour l’instant.</p>
      ) : (
        <ul className={styles.list} aria-label="Profs du cours">
          {teachers.map((teacher) => (
            <li key={teacher.id} className={styles.teacher}>
              {editing?.id === teacher.id ? (
                <form
                  className={styles.edit}
                  onSubmit={(event) => {
                    event.preventDefault()
                    onRename(teacher.id, editing.name)
                    setEditing(null)
                  }}
                >
                  <input
                    aria-label="Renommer le prof"
                    value={editing.name}
                    onChange={(event) => setEditing({ id: teacher.id, name: event.target.value })}
                    onKeyDown={(event) => {
                      if (event.key === 'Escape') {
                        event.stopPropagation()
                        setEditing(null)
                      }
                    }}
                  />
                  <Button type="submit" variant="text">
                    Valider
                  </Button>
                </form>
              ) : (
                <>
                  <button
                    type="button"
                    className={styles.name}
                    title="Renommer le prof"
                    onClick={() => setEditing({ id: teacher.id, name: teacher.name })}
                  >
                    {teacher.name}
                  </button>
                  <button
                    type="button"
                    className={styles.remove}
                    aria-label={`Retirer ${teacher.name}`}
                    onClick={() => onRemove(teacher.id)}
                  >
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                      <path
                        fill="currentColor"
                        d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                      />
                    </svg>
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      <form
        className={styles.add}
        onSubmit={(event) => {
          event.preventDefault()
          add()
        }}
      >
        <input
          aria-label="Nom du prof"
          placeholder="Nom du prof"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
        <Button type="submit" variant="text" disabled={name.trim() === ''}>
          Ajouter le prof
        </Button>
      </form>
    </Dialog>
  )
}
