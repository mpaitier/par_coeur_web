import { countdownLabel } from '../../../../core/utils/dates'
import type { Deadline } from '../../domain/entities/Deadline'
import styles from './DeadlineBanner.module.css'

interface DeadlineBannerProps {
  // Upcoming deadlines of the course, the closest first
  readonly deadlines: readonly Deadline[]
  readonly index: number
  readonly onIndexChange: (index: number) => void
  readonly today: string
}

// Strip showing one upcoming deadline of a course; arrows go through the
// others. The one shown picks the chapters to revise. Same texts as
// NextDeadlineBanner.kt: only the first one is called the next.
export function DeadlineBanner({ deadlines, index, onIndexChange, today }: DeadlineBannerProps) {
  const deadline = deadlines[index]
  if (!deadline) return null
  const count = deadlines.length
  return (
    <section className={styles.banner} aria-label="Échéances du cours">
      {count > 1 && (
        <button
          type="button"
          className={styles.arrow}
          aria-label="Échéance précédente"
          disabled={index === 0}
          onClick={() => onIndexChange(index - 1)}
        >
          ‹
        </button>
      )}
      {count > 1 && (
        <span className={styles.position}>
          {index + 1} / {count}
        </span>
      )}
      <span className={styles.title}>
        {index === 0 ? 'Prochaine échéance' : 'Échéance'} : {deadline.title}
      </span>
      <span className={styles.countdown}>{countdownLabel(deadline.date, today)}</span>
      {count > 1 && (
        <button
          type="button"
          className={styles.arrow}
          aria-label="Échéance suivante"
          disabled={index === count - 1}
          onClick={() => onIndexChange(index + 1)}
        >
          ›
        </button>
      )}
    </section>
  )
}
