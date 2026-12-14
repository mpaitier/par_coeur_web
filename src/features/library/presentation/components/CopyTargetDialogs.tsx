import type { ReactNode } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextField } from '../../../../shared/components/TextField'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import type { CopyTarget } from '../viewmodels/useLibraryCopier'
import styles from './CopyTargetDialogs.module.css'

// Label, value and change of the field that renames the copy
export interface CopyNameField {
  readonly label: string
  readonly value: string
  readonly onChange: (value: string) => void
}

// Chooses the course where a chapter is copied. The name field above the list
// renames the copy.
export function CourseTargetDialog({
  targets,
  nameField,
  onPick,
  onDismiss,
}: {
  readonly targets: readonly CopyTarget[]
  readonly nameField: CopyNameField
  readonly onPick: (course: Course) => void
  readonly onDismiss: () => void
}) {
  return (
    <TargetDialog
      title="Dans quel cours ?"
      emptyMessage={targets.length === 0 ? 'Il faut d’abord créer un cours.' : null}
      nameField={nameField}
      onDismiss={onDismiss}
    >
      <ul className={styles.list} aria-label="Cours">
        {targets.map((target) => (
          <li key={target.course.id}>
            <button type="button" className={styles.row} onClick={() => onPick(target.course)}>
              {target.course.name}
            </button>
          </li>
        ))}
      </ul>
    </TargetDialog>
  )
}

// Chooses the chapter where a definition or a flashcard is copied, by course.
// The name field above the list renames the copy.
export function ChapterTargetDialog({
  targets,
  nameField,
  onPick,
  onDismiss,
}: {
  readonly targets: readonly CopyTarget[]
  readonly nameField: CopyNameField
  readonly onPick: (chapter: Chapter) => void
  readonly onDismiss: () => void
}) {
  const withChapters = targets.filter((it) => it.chapters.length > 0)
  return (
    <TargetDialog
      title="Dans quel chapitre ?"
      emptyMessage={
        withChapters.length === 0 ? 'Il faut d’abord créer un chapitre dans un cours.' : null
      }
      nameField={nameField}
      onDismiss={onDismiss}
    >
      {withChapters.map((target) => (
        <section key={target.course.id} className={styles.group} aria-label={target.course.name}>
          <h3 className={styles.groupTitle}>{target.course.name}</h3>
          <ul className={styles.list}>
            {target.chapters.map((chapter) => (
              <li key={chapter.id}>
                <button type="button" className={styles.row} onClick={() => onPick(chapter)}>
                  {chapter.title}
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </TargetDialog>
  )
}

// emptyMessage replaces the list when there is nothing to choose
function TargetDialog({
  title,
  emptyMessage,
  nameField,
  onDismiss,
  children,
}: {
  readonly title: string
  readonly emptyMessage: string | null
  readonly nameField: CopyNameField
  readonly onDismiss: () => void
  readonly children: ReactNode
}) {
  return (
    <Dialog
      title={title}
      onDismiss={onDismiss}
      actions={
        <Button variant="text" onClick={onDismiss}>
          Annuler
        </Button>
      }
    >
      <TextField label={nameField.label} value={nameField.value} onChange={nameField.onChange} />
      {emptyMessage ? <p className={styles.empty}>{emptyMessage}</p> : <div>{children}</div>}
    </Dialog>
  )
}
