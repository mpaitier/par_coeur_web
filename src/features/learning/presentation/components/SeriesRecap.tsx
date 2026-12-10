import { Button } from '../../../../shared/components/Button'
import type { ExerciseOutcome } from '../viewmodels/useExerciseViewModel'
import styles from './ExercisePanels.module.css'
import { levelLabel } from './levelLabels'
import { LevelTimeline } from './LevelTimeline'

// Every definition of the series with its result and the level it reached
export function SeriesRecap({
  outcomes,
  onFinish,
}: {
  readonly outcomes: readonly ExerciseOutcome[]
  readonly onFinish: () => void
}) {
  return (
    <div className={styles.recap}>
      <p className={styles.score}>
        Réussies : {outcomes.filter((it) => it.passed).length} sur {outcomes.length}
      </p>
      <ul className={styles.outcomes}>
        {outcomes.map((outcome) => (
          <li key={outcome.position} className={styles.panel}>
            <div className={styles.outcomeHead}>
              <span className={styles.outcomeTerm}>{outcome.term}</span>
              <span className={outcome.passed ? styles.success : styles.error}>
                {outcome.passed ? 'Réussi' : 'À revoir'}
              </span>
            </div>
            <LevelTimeline level={outcome.level} />
            <span className={styles.level}>{levelLabel(outcome.level)}</span>
          </li>
        ))}
      </ul>
      <Button fullWidth onClick={onFinish}>
        Terminer
      </Button>
    </div>
  )
}
