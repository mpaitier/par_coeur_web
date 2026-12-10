import { toHexColor } from '../../../../core/utils/color'
import { capitalize, countdownLabel, fullDateLabel } from '../../../../core/utils/dates'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type { DeadlineDetails } from '../../../deadline/domain/entities/Deadline'
import styles from './DayDeadlinesDialog.module.css'

interface DayDeadlinesDialogProps {
  readonly date: string
  readonly today: string
  readonly deadlines: readonly DeadlineDetails[]
  readonly onAddDeadline: () => void
  readonly onEditDeadline: (details: DeadlineDetails) => void
  readonly onDismiss: () => void
}

// The deadlines of one day and their chapters to revise; a click on one opens
// its edition. The bottom sheet of DayDeadlinesSheet.kt, as a dialog here.
export function DayDeadlinesDialog({
  date,
  today,
  deadlines,
  onAddDeadline,
  onEditDeadline,
  onDismiss,
}: DayDeadlinesDialogProps) {
  return (
    <Dialog
      title={capitalize(fullDateLabel(date))}
      onDismiss={onDismiss}
      actions={
        <>
          {date >= today && (
            <Button variant="text" onClick={onAddDeadline}>
              Ajouter une échéance ce jour
            </Button>
          )}
          <Button variant="text" onClick={onDismiss}>
            Fermer
          </Button>
        </>
      }
    >
      <ul className={styles.list}>
        {deadlines.map((details) => (
          <li key={details.deadline.id}>
            <button
              type="button"
              className={styles.deadline}
              aria-label={`Modifier ${details.deadline.title} (${details.course.name})`}
              onClick={() => onEditDeadline(details)}
            >
              <span className={styles.header}>
                <span
                  className={styles.dot}
                  style={{ background: toHexColor(details.course.color) }}
                  aria-hidden="true"
                />
                <span className={styles.names}>
                  <span className={styles.title}>{details.deadline.title}</span>
                  <span className={styles.course}>{details.course.name}</span>
                </span>
                <span className={styles.countdown}>
                  {countdownLabel(details.deadline.date, today)}
                </span>
              </span>
              {details.chapters.length === 0 ? (
                <span className={styles.none}>Aucun chapitre associé</span>
              ) : (
                details.chapters.map((chapter) => (
                  <span key={chapter.id} className={styles.chapter}>
                    • {chapter.title}
                  </span>
                ))
              )}
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  )
}
