import { useState } from 'react'
import {
  LEVEL_NAMINGS,
  STUDY_LEVELS,
  type LevelNaming,
  type StudyLevel,
} from '../../domain/entities/StudyYear'
import styles from './LevelPicker.module.css'
import { levelLabel } from './yearLabels'

interface LevelPickerProps {
  readonly level: StudyLevel
  readonly naming: LevelNaming
  readonly onPick: (level: StudyLevel, naming: LevelNaming) => void
}

// Field showing the chosen level. It opens a grid of 5 rows (the levels) and
// 2 columns (the namings): L1 next to 1re année, up to M2 next to 5e année.
export function LevelPicker({ level, naming, onPick }: LevelPickerProps) {
  const [expanded, setExpanded] = useState(false)
  return (
    <div className={styles.root}>
      <button
        type="button"
        className={styles.field}
        aria-label={`Niveau : ${levelLabel(level, naming)}`}
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span>{levelLabel(level, naming)}</span>
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path fill="currentColor" d="M16.59 8.59 12 13.17 7.41 8.59 6 10l6 6 6-6z" />
        </svg>
      </button>
      {expanded && (
        <div className={styles.grid} role="radiogroup" aria-label="Niveau">
          {STUDY_LEVELS.flatMap((rowLevel) =>
            LEVEL_NAMINGS.map((columnNaming) => {
              const selected = rowLevel === level && columnNaming === naming
              return (
                <button
                  key={`${rowLevel}-${columnNaming}`}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={styles.cell}
                  onClick={() => {
                    setExpanded(false)
                    onPick(rowLevel, columnNaming)
                  }}
                >
                  {levelLabel(rowLevel, columnNaming)}
                </button>
              )
            }),
          )}
        </div>
      )}
    </div>
  )
}
