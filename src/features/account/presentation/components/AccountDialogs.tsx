import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextField } from '../../../../shared/components/TextField'
import type { Reauthentication } from '../../../auth/domain/entities/Reauthentication'
import { AuthErrorMessage } from '../../../auth/presentation/components/AuthErrorMessage'
import { GoogleSignInButton } from '../../../auth/presentation/components/GoogleSignInButton'
import styles from '../../../settings/presentation/components/SettingsSection.module.css'
import type { AccountUiState } from '../viewmodels/useAccountViewModel'

interface SetPasswordDialogProps {
  readonly state: AccountUiState
  readonly onConfirm: (password: string, confirmation: string) => void
  readonly onDismiss: () => void
}

// Adds a password to an account created with Google
export function SetPasswordDialog({ state, onConfirm, onDismiss }: SetPasswordDialogProps) {
  const [password, setPassword] = useState('')
  const [confirmation, setConfirmation] = useState('')
  const confirm = () => onConfirm(password, confirmation)
  return (
    <Dialog
      title="Définir un mot de passe"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button
            variant="text"
            disabled={state.isWorking || password === '' || confirmation === ''}
            onClick={confirm}
          >
            Enregistrer
          </Button>
        </>
      }
    >
      <TextField
        label="Mot de passe"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={setPassword}
        supportingText="6 caractères minimum"
      />
      <TextField
        label="Confirmer le mot de passe"
        type="password"
        autoComplete="new-password"
        value={confirmation}
        onChange={setConfirmation}
        onKeyDown={(event) => {
          if (event.key === 'Enter') confirm()
        }}
        isError={state.passwordsMismatch}
        supportingText={
          state.passwordsMismatch ? 'Les mots de passe ne correspondent pas' : undefined
        }
      />
      <AuthErrorMessage error={state.error} />
    </Dialog>
  )
}

interface DeleteAccountDialogProps {
  readonly state: AccountUiState
  readonly hasPassword: boolean
  readonly onDelete: (reauthentication: Reauthentication) => void
  readonly onDismiss: () => void
}

// Asks for the password, or a new Google sign in, before deleting everything
export function DeleteAccountDialog({
  state,
  hasPassword,
  onDelete,
  onDismiss,
}: DeleteAccountDialogProps) {
  const [password, setPassword] = useState('')
  const deleteWithPassword = () => {
    if (password !== '') onDelete({ kind: 'PASSWORD', password })
  }
  return (
    <Dialog
      title="Supprimer le compte ?"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          {hasPassword && (
            <Button
              variant="text"
              className={styles.danger}
              disabled={state.isWorking || password === ''}
              onClick={deleteWithPassword}
            >
              Supprimer
            </Button>
          )}
        </>
      }
    >
      <p className={styles.value}>
        Le compte est supprimé avec tous ses cours, chapitres, définitions, flashcards, échéances et
        la progression. Impossible de revenir en arrière.
      </p>
      {hasPassword ? (
        <TextField
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          value={password}
          disabled={state.isWorking}
          onChange={setPassword}
          onKeyDown={(event) => {
            if (event.key === 'Enter') deleteWithPassword()
          }}
        />
      ) : (
        <>
          <p className={styles.info}>Pour confirmer, il faut se reconnecter avec Google.</p>
          <GoogleSignInButton
            disabled={state.isWorking}
            onClick={() => onDelete({ kind: 'GOOGLE' })}
          />
        </>
      )}
      <AuthErrorMessage error={state.error} />
    </Dialog>
  )
}
