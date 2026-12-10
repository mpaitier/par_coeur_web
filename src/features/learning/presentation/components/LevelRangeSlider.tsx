import { LEARNING_LEVELS, type LearningLevel } from '../../domain/entities/LearningLevel'
import { levelLabel } from './levelLabels'
import styles from './LevelRangeSlider.module.css'

// Short names of the eight levels under the points: 0 for not started, the
// number of the level, and a "+" for the step with many blanks
const SHORT_LABELS: Record<LearningLevel, string> = {
  NOT_STARTED: '0',
  LEVEL_1_FEW_BLANKS: '1',
  LEVEL_1_MANY_BLANKS: '1+',
  LEVEL_2_FEW_BLANKS: '2',
  LEVEL_2_MANY_BLANKS: '2+',
  LEVEL_3_FEW_BLANKS: '3',
  LEVEL_3_MANY_BLANKS: '3+',
  LEVEL_4: '4',
}

const LAST = LEARNING_LEVELS.length - 1

interface LevelRangeSliderProps {
  readonly from: LearningLevel
  readonly to: LearningLevel
  // Always called with from before or on to: moving one handle past the
  // other one pushes it along
  readonly onChange: (from: LearningLevel, to: LearningLevel) => void
}

// A slider with two handles over the eight levels, from "not started" to the
// blank page. Two range inputs stacked on the same track: the keyboard and
// screen readers use each one like a normal slider.
export function LevelRangeSlider({ from, to, onChange }: LevelRangeSliderProps) {
  const fromIndex = LEARNING_LEVELS.indexOf(from)
  const toIndex = LEARNING_LEVELS.indexOf(to)
  const percent = (index: number) => `${(index * 100) / LAST}%`
  const level = (index: number) => LEARNING_LEVELS[index] ?? 'NOT_STARTED'

  return (
    <div className={styles.root}>
      <div className={styles.slider}>
        <div className={styles.track} />
        <div
          className={styles.range}
          style={{ left: percent(fromIndex), right: `calc(100% - ${percent(toIndex)})` }}
        />
        {LEARNING_LEVELS.map((it, index) => (
          <span
            key={it}
            className={
              index >= fromIndex && index <= toIndex
                ? `${styles.dot} ${styles.inRange}`
                : styles.dot
            }
            style={{ left: percent(index) }}
          />
        ))}
        <input
          type="range"
          className={styles.input}
          min={0}
          max={LAST}
          step={1}
          value={fromIndex}
          // Both handles on the same point in the upper half: the first one
          // on top, or it could never be taken back down
          style={fromIndex === toIndex && fromIndex > LAST / 2 ? { zIndex: 1 } : undefined}
          aria-label="Du niveau"
          aria-valuetext={levelLabel(from)}
          onChange={(event) => {
            const index = Number(event.target.value)
            onChange(level(index), level(Math.max(index, toIndex)))
          }}
        />
        <input
          type="range"
          className={styles.input}
          min={0}
          max={LAST}
          step={1}
          value={toIndex}
          aria-label="Au niveau"
          aria-valuetext={levelLabel(to)}
          onChange={(event) => {
            const index = Number(event.target.value)
            onChange(level(Math.min(index, fromIndex)), level(index))
          }}
        />
      </div>
      <div className={styles.ticks} aria-hidden="true">
        {LEARNING_LEVELS.map((it, index) => (
          <span key={it} className={styles.tick} style={{ left: percent(index) }}>
            {SHORT_LABELS[it]}
          </span>
        ))}
      </div>
      <p className={styles.summary}>
        {from === to ? levelLabel(from) : `${levelLabel(from)} → ${levelLabel(to)}`}
      </p>
    </div>
  )
}
