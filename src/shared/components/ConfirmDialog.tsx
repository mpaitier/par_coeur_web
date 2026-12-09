import { Button } from './Button'
import { Dialog } from './Dialog'

interface ConfirmDialogProps {
  readonly title: string
  readonly message: string
  readonly confirmLabel?: string
  // false for a dialog that only informs
  readonly showCancel?: boolean
  readonly onConfirm: () => void
  readonly onDismiss: () => void
}

// Asks before an action that cannot be undone, like ConfirmDeleteDialog,
// or only informs with showCancel = false
export function ConfirmDialog({
  title,
  message,
  confirmLabel = 'Supprimer',
  showCancel = true,
  onConfirm,
  onDismiss,
}: ConfirmDialogProps) {
  return (
    <Dialog
      title={title}
      onDismiss={onDismiss}
      actions={
        <>
          {showCancel && (
            <Button variant="text" onClick={onDismiss}>
              Annuler
            </Button>
          )}
          <Button variant="text" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <p style={{ margin: 0 }}>{message}</p>
    </Dialog>
  )
}
