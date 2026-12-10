import { HISTORY_SIZE, type FlashcardResult } from '../../domain/entities/Flashcard'
import { RESULT_LABELS } from './resultLabels'
import { ResultMark } from './ResultMark'

const WIDTH = 132
const HEIGHT = 20
const RADIUS = 8
const HEAD_ROOM = 16
const STEP = (WIDTH - 2 * RADIUS - HEAD_ROOM) / (HISTORY_SIZE - 1)
// Stretched, more room between the last mark and the head of the arrow
const STRETCHED_HEAD_ROOM = 26

interface FlashcardHistoryProps {
  readonly results: readonly FlashcardResult[]
  // Takes the whole width of its parent: the arrow goes to the right edge
  readonly stretch?: boolean
}

// The last results of a flashcard on an arrow, the most recent on the right,
// next to the head. Missing results (fewer than four reviews) are small dots.
// Same drawing as FlashcardHistory.kt.
export function FlashcardHistory({ results, stretch = false }: FlashcardHistoryProps) {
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
  const mark = (result: FlashcardResult | null, cx: number, key: number) =>
    result === null ? (
      <circle key={key} cx={cx} cy={y} r={3} style={{ fill: 'var(--on-surface)' }} />
    ) : (
      <ResultMark key={key} result={result} cx={cx} cy={y} radius={RADIUS} />
    )
  const head = (tip: number) => (
    <polyline points={`${tip - 6},${y - 6} ${tip},${y} ${tip - 6},${y + 6}`} />
  )
  const stroke = { stroke: 'var(--outline)' }

  if (!stretch) {
    const tip = WIDTH - 2
    return (
      <svg
        width={WIDTH}
        height={HEIGHT}
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={label}
      >
        <g style={stroke} strokeWidth={2} strokeLinecap="round" fill="none">
          <line x1={RADIUS} y1={y} x2={tip} y2={y} />
          {head(tip)}
        </g>
        {slots.map((result, index) => mark(result, RADIUS + index * STEP, index))}
      </svg>
    )
  }

  // Stretched: the marks are placed in percent of the width, from the first
  // one to the last; the arrow goes on past the last mark to the right edge,
  // in the room left by the padding of the wrapper
  return (
    <div style={{ padding: `0 ${STRETCHED_HEAD_ROOM + 2}px 0 ${RADIUS}px` }}>
      <svg width="100%" height={HEIGHT} overflow="visible" role="img" aria-label={label}>
        <g style={stroke} strokeWidth={2} strokeLinecap="round" fill="none">
          <line x1={0} y1={y} x2="100%" y2={y} />
          <svg x="100%" overflow="visible">
            <line x1={0} y1={y} x2={STRETCHED_HEAD_ROOM} y2={y} />
            {head(STRETCHED_HEAD_ROOM)}
          </svg>
        </g>
        {slots.map((result, index) => (
          <svg key={index} x={`${(index * 100) / (HISTORY_SIZE - 1)}%`} overflow="visible">
            {mark(result, 0, index)}
          </svg>
        ))}
      </svg>
    </div>
  )
}
