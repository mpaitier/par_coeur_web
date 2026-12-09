import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextField } from '../../../../shared/components/TextField'

interface TitleDialogProps {
  readonly title: string
  readonly label: string
  readonly confirmLabel: string
  readonly initial?: string
  readonly onConfirm: (value: string) => void
  readonly onDismiss: () => void
}

// One text to type: a chapter title to create or to rename
export function TitleDialog({
  title,
  label,
  confirmLabel,
  initial = '',
  onConfirm,
  onDismiss,
}: TitleDialogProps) {
  const [value, setValue] = useState(initial)
  const canConfirm = value.trim() !== ''
  const confirm = () => {
    if (canConfirm) onConfirm(value)
  }
  return (
    <Dialog
      title={title}
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button variant="text" disabled={!canConfirm} onClick={confirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form
        onSubmit={(event) => {
          event.preventDefault()
          confirm()
        }}
      >
        <TextField label={label} value={value} onChange={setValue} />
      </form>
    </Dialog>
  )
}
