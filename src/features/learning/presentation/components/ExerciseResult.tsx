import { Button } from '../../../../shared/components/Button'
import type { LearningLevel } from '../../domain/entities/LearningLevel'
import styles from './ExercisePanels.module.css'
import { levelLabel } from './levelLabels'
import { LevelTimeline } from './LevelTimeline'

interface ExerciseResultProps {
  readonly passed: boolean
  readonly targetLevel: LearningLevel
  readonly onRetry: () => void
  readonly onFinish: () => void
  readonly onContinue: () => void
  // Set in a series that is not over
  readonly onNext: (() => void) | null
  // Set once the last definition of a series is done
  readonly onRecap: (() => void) | null
}

// Buttons after the result, same choices as ExerciseResult in ExerciseScreen.kt:
// - failed: try again, then finish (or the next definition in a series)
// - passed in a series: the next definition
// - passed alone: finish, or go on with the next level of the same definition
export function ExerciseResult({
  passed,
  targetLevel,
  onRetry,
  onFinish,
  onContinue,
  onNext,
  onRecap,
}: ExerciseResultProps) {
  return (
    <section className={styles.panel} aria-label="Résultat">
      <h2 className={passed ? styles.success : styles.error} role="status">
        {passed ? 'Réussi !' : 'Pas encore… Le niveau ne change pas.'}
      </h2>
      {passed && (
        <>
          <LevelTimeline level={targetLevel} />
          <p className={styles.level}>{levelLabel(targetLevel)}</p>
        </>
      )}
      {onRecap ? (
        <>
          {!passed && (
            <Button variant="outlined" fullWidth onClick={onRetry}>
              Réessayer
            </Button>
          )}
          <div className={styles.buttons}>
            <Button variant="outlined" onClick={onFinish}>
              Terminer
            </Button>
            <Button onClick={onRecap}>Récap</Button>
          </div>
        </>
      ) : (
        <>
          <div className={styles.buttons}>
            {!passed ? (
              <>
                <Button variant="outlined" onClick={onRetry}>
                  Réessayer
                </Button>
                <Button onClick={onNext ?? onFinish}>
                  {onNext ? 'Définition suivante' : 'Terminer'}
                </Button>
              </>
            ) : onNext ? (
              <Button onClick={onNext}>Définition suivante</Button>
            ) : (
              <>
                <Button variant="outlined" onClick={onFinish}>
                  Terminer
                </Button>
                <Button onClick={onContinue}>Suivant</Button>
              </>
            )}
          </div>
          {onNext && (
            <div className={styles.stop}>
              <Button variant="text" onClick={onFinish}>
                Arrêter la série
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
