import type { FlashcardResult } from '../../domain/entities/Flashcard'
import { RESULT_COLORS } from './resultLabels'

// A circle of the color of the result with its symbol in white: a cross for
// wrong, a wave for almost, a check for right, with the hint or not. Drawn in
// a 20 x 20 box.
const CHECK = 'M6.3 10.2 8.9 12.8 14 7.6'
const SYMBOLS: Record<FlashcardResult, string> = {
  WRONG: 'M6.4 6.4 13.6 13.6 M13.6 6.4 6.4 13.6',
  ALMOST: 'M6 10.4 C7.3 7.5 8.7 7.5 10 10 C11.3 12.5 12.7 12.5 14 9.6',
  HINT: CHECK,
  RIGHT: CHECK,
}

interface ResultMarkProps {
  readonly result: FlashcardResult
  readonly cx: number
  readonly cy: number
  readonly radius: number
}

// Placed inside an svg, centered on (cx, cy)
export function ResultMark({ result, cx, cy, radius }: ResultMarkProps) {
  const scale = radius / 10
  return (
    <g transform={`translate(${cx - radius} ${cy - radius}) scale(${scale})`}>
      <circle cx={10} cy={10} r={10} fill={RESULT_COLORS[result]} />
      <path
        d={SYMBOLS[result]}
        fill="none"
        stroke="#fff"
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </g>
  )
}

// One result on its own, as in the corner of a flashcard during the training
export function ResultBadge({
  result,
  label,
  size = 32,
}: {
  readonly result: FlashcardResult
  readonly label: string
  readonly size?: number
}) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" role="img" aria-label={label}>
      <ResultMark result={result} cx={10} cy={10} radius={10} />
    </svg>
  )
}
