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

// Last question before a large reset. The buttons have swapped places: clicking
// again where the first window was confirmed cancels. The focus goes to "Annuler".
export function FinalResetDialog({ title, message, onConfirm, onDismiss }: ResetDialogProps) {
  return (
    <Dialog
      title={title}
      onDismiss={onDismiss}
      actions={
        <div className={styles.buttons}>
          <Button variant="text" className={styles.reset} data-no-autofocus="" onClick={onConfirm}>
            Réinitialiser
          </Button>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
        </div>
      }
    >
      <p className={styles.message}>{message}</p>
    </Dialog>
  )
}
