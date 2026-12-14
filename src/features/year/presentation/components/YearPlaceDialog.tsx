import { useState } from 'react'
import type { ArgbColor } from '../../../../core/utils/color'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextField } from '../../../../shared/components/TextField'
import { isPeriodOf, periodsOf, seasonOf } from '../../domain/entities/PeriodType'
import type { StudyYear, YearPlace } from '../../domain/entities/StudyYear'
import type { YearChanges } from '../../domain/repositories/YearRepository'
import { YearDialog } from './YearDialog'
import { periodLabel, SEASON_COLORS, SEASON_CONTENT_COLOR, yearLabel } from './yearLabels'
import styles from './YearPlaceDialog.module.css'

const NEW_YEAR = '__new__'

interface YearPlaceDialogProps {
  readonly title: string
  readonly confirmLabel: string
  readonly years: readonly StudyYear[]
  readonly initialPlace: YearPlace
  readonly recentColors: readonly ArgbColor[]
  // Saves a year created on the way and gives it back, to select it
  readonly onCreateYear: (draft: YearChanges) => Promise<StudyYear>
  readonly onConfirm: (place: YearPlace) => void
  readonly onDismiss: () => void
  // Fills the year dialog, with the year of the original course for a copy
  readonly suggestion?: YearChanges
  readonly message?: string
  // A name field above the year, to rename a course while copying it
  readonly nameField?: {
    readonly label: string
    readonly value: string
    readonly onChange: (value: string) => void
  }
}

const DEFAULT_SUGGESTION: YearChanges = {
  level: 'FIRST',
  naming: 'DEGREE',
  color: -12627531,
  periodType: 'SEMESTER',
}

// Chooses a year among those of the user and one of its periods, to move a
// course or to copy one from the library. A year can be created on the way.
// Same as YearPlaceDialog.kt.
export function YearPlaceDialog({
  title,
  confirmLabel,
  years,
  initialPlace,
  recentColors,
  onCreateYear,
  onConfirm,
  onDismiss,
  suggestion = DEFAULT_SUGGESTION,
  message,
  nameField,
}: YearPlaceDialogProps) {
  const [place, setPlace] = useState(initialPlace)
  const [creatingYear, setCreatingYear] = useState(false)
  const year = years.find((it) => it.id === place.yearId)
  // A period that the year does not have (or none yet) falls back to the first one
  const period = year ? (isPeriodOf(year.periodType, place.period) ? place.period : 1) : null

  return (
    <>
      <Dialog
        title={title}
        onDismiss={onDismiss}
        actions={
          <>
            <Button variant="text" onClick={onDismiss}>
              Annuler
            </Button>
            <Button
              variant="text"
              disabled={!year || period === null}
              onClick={() => {
                if (year && period !== null) onConfirm({ yearId: year.id, period })
              }}
            >
              {confirmLabel}
            </Button>
          </>
        }
      >
        {message && <p className={styles.message}>{message}</p>}
        {nameField && (
          <TextField
            label={nameField.label}
            value={nameField.value}
            onChange={nameField.onChange}
          />
        )}
        <label className={styles.field}>
          <span>Année</span>
          <select
            value={year?.id ?? ''}
            onChange={(event) => {
              if (event.target.value === NEW_YEAR) setCreatingYear(true)
              else setPlace({ yearId: event.target.value, period: place.period })
            }}
          >
            {!year && (
              <option value="" disabled>
                Crée d’abord une année.
              </option>
            )}
            {years.map((it) => (
              <option key={it.id} value={it.id}>
                {yearLabel(it)}
              </option>
            ))}
            <option value={NEW_YEAR}>Créer une année…</option>
          </select>
        </label>
        {year && period !== null && (
          <div className={styles.periods} role="radiogroup" aria-label="Période">
            {periodsOf(year.periodType).map((candidate) => {
              const selected = candidate === period
              return (
                <button
                  key={candidate}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  className={styles.chip}
                  style={
                    selected
                      ? {
                          background: SEASON_COLORS[seasonOf(year.periodType, candidate)],
                          color: SEASON_CONTENT_COLOR,
                          borderColor: 'transparent',
                        }
                      : undefined
                  }
                  onClick={() => setPlace({ yearId: year.id, period: candidate })}
                >
                  {periodLabel(year.periodType, candidate)}
                </button>
              )
            })}
          </div>
        )}
      </Dialog>
      {creatingYear && (
        <YearDialog
          initial={suggestion}
          recentColors={recentColors}
          editing={false}
          onConfirm={(draft) => {
            setCreatingYear(false)
            void onCreateYear(draft).then((created) =>
              setPlace((current) => ({ yearId: created.id, period: current.period })),
            )
          }}
          onDismiss={() => setCreatingYear(false)}
        />
      )}
    </>
  )
}
