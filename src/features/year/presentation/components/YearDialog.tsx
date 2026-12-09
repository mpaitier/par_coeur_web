import { useState } from 'react'
import type { ArgbColor } from '../../../../core/utils/color'
import { Button } from '../../../../shared/components/Button'
import { ColorPickerDialog, ColorSwatch } from '../../../../shared/components/ColorPicker'
import { Dialog } from '../../../../shared/components/Dialog'
import type { YearChanges } from '../../domain/repositories/YearRepository'
import { LevelPicker } from './LevelPicker'
import { PeriodTypeSelector } from './PeriodTypeSelector'
import styles from './YearDialog.module.css'

interface YearDialogProps {
  readonly initial: YearChanges
  readonly recentColors: readonly ArgbColor[]
  // Changes the title and the confirm button
  readonly editing: boolean
  readonly onConfirm: (draft: YearChanges) => void
  readonly onDismiss: () => void
}

// Level, color and split (semesters or trimesters) of a year
export function YearDialog({
  initial,
  recentColors,
  editing,
  onConfirm,
  onDismiss,
}: YearDialogProps) {
  const [draft, setDraft] = useState(initial)
  const [pickingColor, setPickingColor] = useState(false)

  return (
    <>
      <Dialog
        title={editing ? 'Modifier l’année' : 'Nouvelle année'}
        onDismiss={onDismiss}
        actions={
          <>
            <Button variant="text" onClick={onDismiss}>
              Annuler
            </Button>
            <Button variant="text" onClick={() => onConfirm(draft)}>
              {editing ? 'Enregistrer' : 'Créer'}
            </Button>
          </>
        }
      >
        <LevelPicker
          level={draft.level}
          naming={draft.naming}
          onPick={(level, naming) => setDraft((d) => ({ ...d, level, naming }))}
        />
        <div className={styles.colorRow}>
          <span>Couleur de l’année</span>
          <ColorSwatch
            color={draft.color}
            label="Changer la couleur de l’année"
            onClick={() => setPickingColor(true)}
          />
        </div>
        <PeriodTypeSelector
          type={draft.periodType}
          onChange={(periodType) => setDraft((d) => ({ ...d, periodType }))}
        />
      </Dialog>
      {pickingColor && (
        <ColorPickerDialog
          initialColor={draft.color}
          recentColors={recentColors}
          onConfirm={(color) => {
            setDraft((d) => ({ ...d, color }))
            setPickingColor(false)
          }}
          onDismiss={() => setPickingColor(false)}
        />
      )}
    </>
  )
}
