import { countdownLabel, daysBetween, fullDateLabel } from '../../../../core/utils/dates'
import { ActionsMenu } from '../../../../shared/components/ActionsMenu'
import type { Deadline } from '../../domain/entities/Deadline'
import styles from './DeadlineCard.module.css'

interface DeadlineCardProps {
  readonly deadline: Deadline
  // Titles of the chapters to revise, in the order of the course
  readonly chapterTitles: readonly string[]
  readonly today: string
  readonly onEdit: () => void
  readonly onDelete: () => void
}

// A deadline of a course: title, full date, chapters, and the time left.
// Same as DeadlineCard.kt.
export function DeadlineCard({
  deadline,
  chapterTitles,
  today,
  onEdit,
  onDelete,
}: DeadlineCardProps) {
  const isPast = daysBetween(today, deadline.date) < 0
  return (
    <article className={styles.card} aria-label={deadline.title}>
      <div className={styles.body}>
        <h2 className={styles.title}>{deadline.title}</h2>
        <p className={styles.line}>{fullDateLabel(deadline.date)}</p>
        {chapterTitles.length > 0 && <p className={styles.chapters}>{chapterTitles.join(', ')}</p>}
        {deadline.reminderDays.length > 0 && (
          <p className={styles.line}>
            Rappels : {deadline.reminderDays.map((days) => `J-${days}`).join(', ')}
          </p>
        )}
      </div>
      <span className={isPast ? styles.past : styles.countdown}>
        {countdownLabel(deadline.date, today)}
      </span>
      <ActionsMenu
        label={`Plus d’actions pour ${deadline.title}`}
        actions={[
          { label: 'Modifier', icon: 'edit', onSelect: onEdit },
          { label: 'Supprimer', icon: 'delete', onSelect: onDelete },
        ]}
      />
    </article>
  )
}
