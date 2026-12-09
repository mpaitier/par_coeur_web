import { HISTORY_SIZE, type FlashcardResult } from '../../domain/entities/Flashcard'
import { RESULT_LABELS } from './resultLabels'
import { ResultMark } from './ResultMark'

const WIDTH = 132
const HEIGHT = 20
const RADIUS = 8
const HEAD_ROOM = 16
const STEP = (WIDTH - 2 * RADIUS - HEAD_ROOM) / (HISTORY_SIZE - 1)

// The last results of a flashcard on an arrow, the most recent on the right,
// next to the head. Missing results (fewer than four reviews) are small dots.
// Same drawing as FlashcardHistory.kt.
export function FlashcardHistory({ results }: { readonly results: readonly FlashcardResult[] }) {
  const recent = results.slice(-HISTORY_SIZE)
  const slots: (FlashcardResult | null)[] = [
    ...Array.from({ length: HISTORY_SIZE - recent.length }, () => null),
    ...recent,
  ]
  const label =
    results.length === 0
      ? 'Jamais révisée'
      : `Derniers résultats : ${results.map((it) => RESULT_LABELS[it]).join(', ')}`
  const y = HEIGHT / 2
  const tip = WIDTH - 2
  return (
    <svg
      width={WIDTH}
      height={HEIGHT}
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={label}
    >
      <g style={{ stroke: 'var(--outline)' }} strokeWidth={2} strokeLinecap="round" fill="none">
        <line x1={RADIUS} y1={y} x2={tip} y2={y} />
        <polyline points={`${tip - 6},${y - 6} ${tip},${y} ${tip - 6},${y + 6}`} />
      </g>
      {slots.map((result, index) => {
        const cx = RADIUS + index * STEP
        return result === null ? (
          <circle key={index} cx={cx} cy={y} r={3} style={{ fill: 'var(--on-surface)' }} />
        ) : (
          <ResultMark key={index} result={result} cx={cx} cy={y} radius={RADIUS} />
        )
      })}
    </svg>
  )
}
