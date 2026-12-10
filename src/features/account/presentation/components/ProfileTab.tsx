import { Button } from '../../../../shared/components/Button'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import {
  SettingsInfo,
  SettingsSection,
} from '../../../settings/presentation/components/SettingsSection'
import { useProfileViewModel } from '../viewmodels/useProfileViewModel'
import { ProfileFields } from './ProfileFields'

// Username, school and class year, like ProfileTab.kt
export function ProfileTab() {
  const user = useCurrentUser()
  const vm = useProfileViewModel(user.id)
  return (
    <SettingsSection title="Profil">
      <form
        onSubmit={(event) => {
          event.preventDefault()
          void vm.save()
        }}
        style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
      >
        <ProfileFields
          username={vm.state.username}
          usernameError={vm.state.usernameError}
          onUsernameChange={vm.onUsernameChange}
          school={vm.state.school}
          promo={vm.state.promo}
          schoolSuggestions={vm.schoolSuggestions}
          onSchoolChange={vm.onSchoolChange}
          onPromoChange={vm.onPromoChange}
        />
        <Button type="submit" fullWidth disabled={!vm.canSave || !vm.hasChanges}>
          Enregistrer
        </Button>
      </form>
      <SettingsInfo>
        Le nom d’utilisateur, l’école et la promo accompagnent ce que tu partages dans la librairie.
      </SettingsInfo>
    </SettingsSection>
  )
}
