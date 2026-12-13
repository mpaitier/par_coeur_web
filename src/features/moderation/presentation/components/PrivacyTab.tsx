import { ButtonLink } from '../../../../shared/components/Button'
import { Routes } from '../../../../navigation/routes'
import { SettingsSection } from '../../../settings/presentation/components/SettingsSection'

// Published with the code of the app, readable without an account
export const PRIVACY_POLICY_URL =
  'https://github.com/mpaitier/par_coeur/blob/main/docs/confidentialite.md'

// The terms of use and the privacy policy, like PrivacyTab.kt
export function PrivacyTab() {
  return (
    <SettingsSection title="Documents">
      <ButtonLink variant="outlined" to={Routes.terms}>
        Conditions d’utilisation
      </ButtonLink>
      <ButtonLink variant="outlined" to={PRIVACY_POLICY_URL} target="_blank" rel="noreferrer">
        Politique de confidentialité
      </ButtonLink>
    </SettingsSection>
  )
}
