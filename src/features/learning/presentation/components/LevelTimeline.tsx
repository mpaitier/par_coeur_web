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

interface LevelTimelineProps {
  readonly level: LearningLevel
  // Takes the whole width of its parent, the points spread from edge to edge
  readonly stretch?: boolean
}

// Four points joined by a line, like LevelTimeline.kt: the passed levels take
// the color of the last one passed, a level passed with few blanks only is a
// ring of the next color
export function LevelTimeline({ level, stretch = false }: LevelTimelineProps) {
  const completed = completedLevels(level)
  const doneColor = LEVEL_COLORS[completed - 1] ?? INACTIVE
  const halfwayColor = LEVEL_COLORS[completed] ?? INACTIVE
  // Stretched, the points are placed in percent of the width; the padding of
  // the wrapper leaves room for the half of the first and last points
  const points: (number | string)[] = Array.from({ length: LEVEL_COUNT }, (_, index) =>
    stretch ? `${(index * 100) / (LEVEL_COUNT - 1)}%` : RADIUS + index * STEP,
  )
  const height = 2 * RADIUS + 4
  const y = RADIUS + 2

  const drawing = (
    <svg
      width={stretch ? '100%' : WIDTH}
      height={height}
      viewBox={stretch ? undefined : `0 0 ${WIDTH} ${height}`}
      overflow="visible"
      role="img"
      aria-label={levelLabel(level)}
    >
      {points.slice(1).map((x, index) => (
        <line
          key={index}
          x1={points[index]}
          x2={x}
          y1={y}
          y2={y}
          strokeWidth={LINE}
          // A segment is colored once the point at its end is reached
          style={{ stroke: index + 1 < completed ? doneColor : INACTIVE }}
        />
      ))}
      {points.map((x, index) => {
        if (index === completed && isHalfway(level)) {
          return (
            <g key={index}>
              <circle cx={x} cy={y} r={RADIUS} style={{ fill: INACTIVE }} />
              <circle
                cx={x}
                cy={y}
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
            key={index}
            cx={x}
            cy={y}
            r={RADIUS}
            style={{ fill: index < completed ? doneColor : INACTIVE }}
          />
        )
      })}
    </svg>
  )

  if (!stretch) return drawing
  return <div style={{ padding: `0 ${RADIUS}px` }}>{drawing}</div>
}
