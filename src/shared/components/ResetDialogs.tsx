import { Button } from './Button'
import { Dialog } from './Dialog'
import { HoldButton } from './HoldButton'
import styles from './ResetDialogs.module.css'

interface ResetDialogProps {
  readonly title: string
  readonly message: string
  readonly onConfirm: () => void
  readonly onDismiss: () => void
}

// Confirmation of a reset: the button has to be held for two seconds
export function ConfirmResetDialog({ title, message, onConfirm, onDismiss }: ResetDialogProps) {
  return (
    <Dialog
      title={title}
      onDismiss={onDismiss}
      actions={
        <div className={styles.buttons}>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <HoldButton label="Réinitialiser" onHeld={onConfirm} />
        </div>
      }
    >
      <p className={styles.message}>{message}</p>
    </Dialog>
  )
}
