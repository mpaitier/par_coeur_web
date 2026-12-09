import { useState } from 'react'
import type { ArgbColor } from '../../../../core/utils/color'
import { Button } from '../../../../shared/components/Button'
import { Checkbox } from '../../../../shared/components/Checkbox'
import { ColorPickerDialog, ColorSwatch } from '../../../../shared/components/ColorPicker'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextField } from '../../../../shared/components/TextField'
import type { CourseDraft } from '../../domain/usecases/CourseUseCases'
import styles from './CourseDialog.module.css'

interface CourseDialogProps {
  readonly initial: CourseDraft
  readonly recentColors: readonly ArgbColor[]
  readonly editing: boolean
  readonly onConfirm: (draft: CourseDraft) => void
  readonly onDismiss: () => void
}

// Name, color and chapter numbering of a course
export function CourseDialog({
  initial,
  recentColors,
  editing,
  onConfirm,
  onDismiss,
}: CourseDialogProps) {
  const [draft, setDraft] = useState(initial)
  const [pickingColor, setPickingColor] = useState(false)
  const canConfirm = draft.name.trim() !== ''
  const confirm = () => {
    if (canConfirm) onConfirm(draft)
  }

  return (
    <>
      <Dialog
        title={editing ? 'Modifier le cours' : 'Nouveau cours'}
        onDismiss={onDismiss}
        actions={
          <>
            <Button variant="text" onClick={onDismiss}>
              Annuler
            </Button>
            <Button variant="text" disabled={!canConfirm} onClick={confirm}>
              {editing ? 'Enregistrer' : 'Créer'}
            </Button>
          </>
        }
      >
        <form
          className={styles.form}
          onSubmit={(event) => {
            event.preventDefault()
            confirm()
          }}
        >
          <TextField
            label="Nom du cours"
            value={draft.name}
            onChange={(name) => setDraft((d) => ({ ...d, name }))}
          />
          <div className={styles.colorRow}>
            <span>Couleur du cours</span>
            <ColorSwatch
              color={draft.color}
              label="Changer la couleur du cours"
              onClick={() => setPickingColor(true)}
            />
          </div>
          <Checkbox
            label="Numéroter automatiquement les chapitres"
            checked={draft.numberedChapters}
            onChange={(numberedChapters) => setDraft((d) => ({ ...d, numberedChapters }))}
          />
        </form>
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
