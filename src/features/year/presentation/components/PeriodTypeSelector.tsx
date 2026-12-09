import type { PeriodType } from '../../domain/entities/PeriodType'
import styles from './PeriodTypeSelector.module.css'

interface PeriodTypeSelectorProps {
  readonly type: PeriodType
  readonly onChange: (type: PeriodType) => void
}

// Semesters or trimesters: two choices of equal weight, not an on/off switch.
// The chosen word is large, bold and colored; the triangle in the middle
// points towards it. A click on a word or on the triangle switches.
export function PeriodTypeSelector({ type, onChange }: PeriodTypeSelectorProps) {
  const trimesters = type === 'TRIMESTER'
  return (
    <div className={styles.root} role="radiogroup" aria-label="Découpage de l’année">
      <button
        type="button"
        role="radio"
        aria-checked={!trimesters}
        className={styles.choice}
        onClick={() => onChange('SEMESTER')}
      >
        Semestres
      </button>
      <button
        type="button"
        className={styles.track}
        aria-hidden="true"
        tabIndex={-1}
        onClick={() => onChange(trimesters ? 'SEMESTER' : 'TRIMESTER')}
      >
        <span className={trimesters ? `${styles.triangle} ${styles.right}` : styles.triangle} />
      </button>
      <button
        type="button"
        role="radio"
        aria-checked={trimesters}
        className={styles.choice}
        onClick={() => onChange('TRIMESTER')}
      >
        Trimestres
      </button>
    </div>
  )
}
