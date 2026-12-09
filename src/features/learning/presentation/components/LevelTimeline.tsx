import {
  completedLevels,
  isHalfway,
  LEVEL_COUNT,
  type LearningLevel,
} from '../../domain/entities/LearningLevel'
import { levelLabel } from './levelLabels'

// One color per level, same as LevelColors.kt: red, orange, amber, green
const LEVEL_COLORS = ['#F44336', '#FF9800', '#FFC107', '#4CAF50']
const INACTIVE = 'var(--outline-variant)'

const RADIUS = 6
const LINE = 3
const STEP = 40
const WIDTH = 2 * RADIUS + (LEVEL_COUNT - 1) * STEP

// Four points joined by a line, like LevelTimeline.kt: the passed levels take
// the color of the last one passed, a level passed with few blanks only is a
// ring of the next color
export function LevelTimeline({ level }: { readonly level: LearningLevel }) {
  const completed = completedLevels(level)
  const doneColor = LEVEL_COLORS[completed - 1] ?? INACTIVE
  const halfwayColor = LEVEL_COLORS[completed] ?? INACTIVE
  const points = Array.from({ length: LEVEL_COUNT }, (_, index) => RADIUS + index * STEP)

  return (
    <svg
      width={WIDTH}
      height={2 * RADIUS + 4}
      viewBox={`0 0 ${WIDTH} ${2 * RADIUS + 4}`}
      role="img"
      aria-label={levelLabel(level)}
    >
      {points.slice(1).map((x, index) => (
        <line
          key={x}
          x1={points[index]}
          x2={x}
          y1={RADIUS + 2}
          y2={RADIUS + 2}
          strokeWidth={LINE}
          // A segment is colored once the point at its end is reached
          style={{ stroke: index + 1 < completed ? doneColor : INACTIVE }}
        />
      ))}
      {points.map((x, index) => {
        if (index === completed && isHalfway(level)) {
          return (
            <g key={x}>
              <circle cx={x} cy={RADIUS + 2} r={RADIUS} style={{ fill: INACTIVE }} />
              <circle
                cx={x}
                cy={RADIUS + 2}
                r={RADIUS - LINE / 2}
                fill="none"
                strokeWidth={LINE}
                style={{ stroke: halfwayColor }}
              />
            </g>
          )
        }
        return (
          <circle
            key={x}
            cx={x}
            cy={RADIUS + 2}
            r={RADIUS}
            style={{ fill: index < completed ? doneColor : INACTIVE }}
          />
        )
      })}
    </svg>
  )
}
