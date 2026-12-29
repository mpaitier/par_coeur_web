import type { RoundStep } from '../viewmodels/useFlashcardTrainingViewModel'
import { RESULT_COLORS } from './resultLabels'
import styles from './RoundProgress.module.css'

interface RoundProgressProps {
  readonly steps: readonly RoundStep[]
  // Index of the card on screen
  readonly current: number
}

// Past these numbers of cards, the gaps would leave no room for the colors
const WIDE_GAP_MAX = 40
const THIN_GAP_MAX = 120

function colorOf({ previous, result }: RoundStep): string | undefined {
  if (result !== null) return RESULT_COLORS[result]
  return previous !== null
    ? `color-mix(in srgb, ${RESULT_COLORS[previous]} 40%, var(--surface))`
    : undefined
}

// The round at a glance: one piece per card, which takes the color of its
// result. A card still to do has the color of its last result, lighter. The
// card on screen has a taller piece.
export function RoundProgress({ steps, current }: RoundProgressProps) {
  const done = steps.filter((it) => it.done).length
  const gap = steps.length <= WIDE_GAP_MAX ? 3 : steps.length <= THIN_GAP_MAX ? 1 : 0
  return (
    <div
      role="progressbar"
      aria-label="Avancement de la série"
      aria-valuemin={0}
      aria-valuemax={steps.length}
      aria-valuenow={done}
      aria-valuetext={`${done} sur ${steps.length}`}
      className={styles.bar}
      style={{ gap }}
    >
      {steps.map((step, index) => (
        <span
          key={index}
          className={[styles.step, index === current ? styles.current : '']
            .filter(Boolean)
            .join(' ')}
          data-previous={step.previous ?? undefined}
          data-result={step.result ?? undefined}
          data-done={step.done}
          style={{ background: colorOf(step) }}
        />
      ))}
    </div>
  )
}
