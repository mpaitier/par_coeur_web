import { useAppContainer } from '../../../../core/di/AppContainer'
import { Button } from '../../../../shared/components/Button'
import { FormCard } from '../../../../shared/components/FormCard'
import styles from '../../../../shared/components/FormCard.module.css'
import { SignOutUseCase } from '../../../auth/domain/usecases/SignOutUseCase'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { ProfileFields } from '../components/ProfileFields'
import { useProfileViewModel } from '../viewmodels/useProfileViewModel'

// Last page after an account is created, also shown to the accounts created
// before usernames existed: a username, required, then the school and the
// class year, both optional. The router leaves this screen once the
// username is reserved.
export function ProfileSetupScreen() {
  const user = useCurrentUser()
  const { authRepository } = useAppContainer()
  const {
    state,
    schoolSuggestions,
    canSave,
    onUsernameChange,
    onSchoolChange,
    onPromoChange,
    save,
  } = useProfileViewModel(user.id)

  return (
    <FormCard
      title="Ton profil"
      intro={
        <>
          <p className={styles.intro}>
            Dernière étape : choisis ton nom d’utilisateur. Il s’affichera avec ce que tu partages
            dans la librairie, tout comme ton école et ta promo.
          </p>
          <p className={styles.hint}>
            L’école et la promo sont facultatives. Tu pourras tout changer plus tard dans les
            paramètres.
          </p>
        </>
      }
      onSubmit={() => void save()}
      footer={
        // Web only: a way out for someone who signed in with the wrong account
        <Button variant="text" onClick={() => void new SignOutUseCase(authRepository).execute()}>
          Se déconnecter
        </Button>
      }
    >
      <ProfileFields
        username={state.username}
        usernameError={state.usernameError}
        onUsernameChange={onUsernameChange}
        school={state.school}
        promo={state.promo}
        schoolSuggestions={schoolSuggestions}
        onSchoolChange={onSchoolChange}
        onPromoChange={onPromoChange}
      />
      <Button type="submit" fullWidth disabled={!canSave}>
        Terminer
      </Button>
    </FormCard>
  )
}
