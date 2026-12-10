import { useState, type ReactNode } from 'react'
import { fullDateLabel } from '../../../../core/utils/dates'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextField } from '../../../../shared/components/TextField'
import { DEFAULT_REMINDER_DAYS, type DeadlineForm } from '../../domain/entities/Deadline'
import { normalizeReminderDays } from '../../domain/usecases/DeadlineUseCases'
import type { ChapterChoice } from './chapterChoices'
import styles from './DeadlineDialog.module.css'

const MAX_REMINDER_DIGITS = 3

interface DeadlineDialogProps {
  readonly title: string
  readonly confirmLabel: string
  readonly chapters: readonly ChapterChoice[]
  readonly initial: Partial<DeadlineForm> & { readonly date: string }
  readonly onConfirm: (form: DeadlineForm) => void
  readonly onDismiss: () => void
  // false while something else is missing (the course, in the calendar)
  readonly canConfirm?: boolean
  // Shown above the fields: the calendar puts the course choice there
  readonly header?: ReactNode
}

// Creates or edits a deadline: title, date, chapters to revise among those of
// the course, and reminders in days before the date. Same as DeadlineDialog.kt.
export function DeadlineDialog({
  title,
  confirmLabel,
  chapters,
  initial,
  onConfirm,
  onDismiss,
  canConfirm = true,
  header,
}: DeadlineDialogProps) {
  const [deadlineTitle, setDeadlineTitle] = useState(initial.title ?? '')
  const [date, setDate] = useState(initial.date)
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set(initial.chapterIds))
  const [reminderDays, setReminderDays] = useState<readonly number[]>(
    initial.reminderDays ?? DEFAULT_REMINDER_DAYS,
  )
  const [newReminder, setNewReminder] = useState('')

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setSelected(next)
  }
  const addReminder = () => {
    const days = Number(newReminder)
    if (days > 0) setReminderDays(normalizeReminderDays([...reminderDays, days]))
    setNewReminder('')
  }
  const valid = canConfirm && deadlineTitle.trim() !== '' && date !== ''
  const confirm = () => {
    if (!valid) return
    onConfirm({
      title: deadlineTitle.trim(),
      date,
      // In the order of the chapters in the course
      chapterIds: chapters.map((it) => it.id).filter((id) => selected.has(id)),
      reminderDays,
    })
  }

  return (
    <Dialog
      title={title}
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button variant="text" disabled={!valid} onClick={confirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className={styles.form}>
        {header}
        <TextField
          label="Intitulé (partiel, oral…)"
          value={deadlineTitle}
          onChange={setDeadlineTitle}
          onKeyDown={(event) => {
            if (event.key === 'Enter') confirm()
          }}
        />
        <TextField
          label="Date"
          type="date"
          value={date}
          onChange={setDate}
          required
          supportingText={date === '' ? 'Choisis une date' : fullDateLabel(date)}
          isError={date === ''}
        />

        <div className={styles.sectionTitle}>
          <span>Chapitres à réviser</span>
          {chapters.length > 0 && (
            <span className={styles.count}>
              {selected.size} / {chapters.length}
            </span>
          )}
        </div>
        {chapters.length === 0 ? (
          <p className={styles.hint}>Ce cours n’a pas encore de chapitre.</p>
        ) : (
          <div className={styles.checklist} role="group" aria-label="Chapitres à réviser">
            {chapters.map((chapter) => (
              <label key={chapter.id} className={styles.checkRow}>
                <input
                  type="checkbox"
                  checked={selected.has(chapter.id)}
                  onChange={() => toggle(chapter.id)}
                />
                <span>{chapter.label}</span>
              </label>
            ))}
          </div>
        )}

        <div className={styles.sectionTitle}>
          <span>Rappels</span>
        </div>
        <p className={styles.hint}>Envoyés par l’app sur le téléphone.</p>
        {reminderDays.length === 0 ? (
          <p className={styles.hint}>Aucun rappel</p>
        ) : (
          <ul className={styles.reminders} aria-label="Rappels">
            {reminderDays.map((days) => (
              <li key={days} className={styles.reminder}>
                J-{days}
                <button
                  type="button"
                  className={styles.remove}
                  aria-label={`Retirer le rappel J-${days}`}
                  onClick={() => setReminderDays(reminderDays.filter((it) => it !== days))}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className={styles.reminderInput}>
          <TextField
            label="Jours avant"
            inputMode="numeric"
            value={newReminder}
            onChange={(value) =>
              setNewReminder(value.replace(/\D/g, '').slice(0, MAX_REMINDER_DIGITS))
            }
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                addReminder()
              }
            }}
          />
          <Button
            variant="outlined"
            aria-label="Ajouter le rappel"
            disabled={newReminder === ''}
            onClick={addReminder}
          >
            Ajouter
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
