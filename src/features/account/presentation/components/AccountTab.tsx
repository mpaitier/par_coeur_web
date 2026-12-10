import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { hasPassword } from '../../../auth/domain/entities/User'
import { AuthErrorMessage } from '../../../auth/presentation/components/AuthErrorMessage'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import {
  SettingsInfo,
  SettingsSection,
} from '../../../settings/presentation/components/SettingsSection'
import styles from '../../../settings/presentation/components/SettingsSection.module.css'
import type { AccountMessage, AccountUiState } from '../viewmodels/useAccountViewModel'
import { useAccountViewModel } from '../viewmodels/useAccountViewModel'
import { DeleteAccountDialog, SetPasswordDialog } from './AccountDialogs'

type AccountDialog = 'NONE' | 'SET_PASSWORD' | 'DELETE'

// Address, password, sign out and deletion, like AccountTab.kt
export function AccountTab() {
  const user = useCurrentUser()
  const vm = useAccountViewModel(user)
  const [openDialog, setDialog] = useState<AccountDialog>('NONE')
  const { state } = vm
  // The password dialog closes once the password is saved
  const dialog =
    openDialog === 'SET_PASSWORD' && state.message === 'PASSWORD_SET' ? 'NONE' : openDialog
  const open = (target: AccountDialog) => {
    vm.clearFeedback()
    setDialog(target)
  }

  // While a dialog is open, its feedback is shown in the dialog
  const feedbackState = dialog === 'NONE' ? state : null
  return (
    <>
      <SettingsSection title="Adresse e-mail">
        <div>
          <p className={styles.info}>Connecté avec</p>
          <p className={styles.value}>{user.email}</p>
        </div>
        {user.isEmailVerified ? (
          <p className={styles.success}>Adresse vérifiée</p>
        ) : (
          <>
            <p className={styles.error}>Adresse pas encore vérifiée</p>
            <Button
              variant="outlined"
              fullWidth
              disabled={state.isWorking}
              onClick={vm.resendVerification}
            >
              Renvoyer l’e-mail de vérification
            </Button>
            <Feedback
              state={feedbackState}
              success="VERIFICATION_SENT"
              text="E-mail envoyé. Après avoir cliqué sur le lien, revenir sur cette page pour mettre à jour le statut."
            />
          </>
        )}
      </SettingsSection>

      <SettingsSection title="Mot de passe">
        {hasPassword(user) ? (
          <>
            <p className={styles.value}>La connexion par e-mail et mot de passe est active.</p>
            <Button
              variant="outlined"
              fullWidth
              disabled={state.isWorking}
              onClick={vm.sendPasswordChangeEmail}
            >
              Recevoir un e-mail pour changer le mot de passe
            </Button>
            <Feedback
              state={feedbackState}
              success="PASSWORD_EMAIL_SENT"
              text="E-mail envoyé, le lien qu’il contient permet de choisir un nouveau mot de passe."
            />
          </>
        ) : (
          <>
            <p className={styles.value}>
              Compte créé avec Google. Un mot de passe permet aussi de se connecter avec l’adresse
              e-mail.
            </p>
            <Button fullWidth disabled={state.isWorking} onClick={() => open('SET_PASSWORD')}>
              Définir un mot de passe
            </Button>
          </>
        )}
        <Feedback state={feedbackState} success="PASSWORD_SET" text="Mot de passe enregistré" />
      </SettingsSection>

      <SettingsSection title="Connexion">
        <Button variant="outlined" fullWidth onClick={vm.signOut}>
          Se déconnecter
        </Button>
        <SettingsInfo>
          Les cours restent enregistrés sur le compte et reviennent à la prochaine connexion, sur ce
          navigateur, un autre ou le téléphone.
        </SettingsInfo>
      </SettingsSection>

      <SettingsSection title="Suppression">
        <SettingsInfo>
          Le compte est supprimé avec tous ses cours, chapitres, définitions, flashcards, échéances
          et la progression. Impossible de revenir en arrière.
        </SettingsInfo>
        <Button variant="text" className={styles.danger} onClick={() => open('DELETE')}>
          Supprimer mon compte
        </Button>
      </SettingsSection>

      {dialog === 'SET_PASSWORD' && (
        <SetPasswordDialog
          state={state}
          onConfirm={vm.linkPassword}
          onDismiss={() => setDialog('NONE')}
        />
      )}
      {dialog === 'DELETE' && (
        <DeleteAccountDialog
          state={state}
          hasPassword={hasPassword(user)}
          onDelete={vm.deleteAccount}
          onDismiss={() => setDialog('NONE')}
        />
      )}
    </>
  )
}

// Result of the last action of a section: its confirmation or its error
function Feedback({
  state,
  success,
  text,
}: {
  readonly state: AccountUiState | null
  readonly success: AccountMessage
  readonly text: string
}) {
  if (!state || state.action !== success) return null
  if (state.message === success) return <p className={styles.success}>{text}</p>
  return <AuthErrorMessage error={state.error} />
}
