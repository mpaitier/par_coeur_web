import { Button, ButtonLink } from '../../../../shared/components/Button'
import { Routes } from '../../../../navigation/routes'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import {
  SettingsInfo,
  SettingsSection,
} from '../../../settings/presentation/components/SettingsSection'
import { useBlockedUsersViewModel } from '../viewmodels/useBlockedUsersViewModel'
import styles from './PrivacyTab.module.css'

// Published with the code of the app, readable without an account
export const PRIVACY_POLICY_URL =
  'https://github.com/mpaitier/par_coeur/blob/main/docs/confidentialite.md'

// Blocked authors, and the terms of use and the privacy policy, like PrivacyTab.kt
export function PrivacyTab() {
  const user = useCurrentUser()
  const vm = useBlockedUsersViewModel(user.id)
  return (
    <>
      <SettingsSection title="Auteurs bloqués">
        {vm.blockedUsers.length === 0 ? (
          <SettingsInfo>
            Aucun auteur bloqué. Dans la librairie, le menu d’un résultat permet de bloquer son
            auteur : ses contenus n’apparaissent plus dans tes recherches.
          </SettingsInfo>
        ) : (
          <>
            <ul className={styles.list}>
              {vm.blockedUsers.map((blocked) => {
                const name =
                  blocked.username.trim() === ''
                    ? 'Auteur sans nom d’utilisateur'
                    : blocked.username
                return (
                  <li key={blocked.userId} className={styles.row}>
                    <span className={styles.name}>{name}</span>
                    <Button
                      variant="text"
                      aria-label={`Débloquer ${name}`}
                      onClick={() => vm.unblock(blocked.userId)}
                    >
                      Débloquer
                    </Button>
                  </li>
                )
              })}
            </ul>
            <SettingsInfo>
              Leurs contenus n’apparaissent pas dans tes recherches. Les copies déjà faites restent
              dans tes cours.
            </SettingsInfo>
          </>
        )}
      </SettingsSection>
      <SettingsSection title="Documents">
        <ButtonLink variant="outlined" to={Routes.terms}>
          Conditions d’utilisation
        </ButtonLink>
        <ButtonLink variant="outlined" to={PRIVACY_POLICY_URL} target="_blank" rel="noreferrer">
          Politique de confidentialité
        </ButtonLink>
      </SettingsSection>
    </>
  )
}
