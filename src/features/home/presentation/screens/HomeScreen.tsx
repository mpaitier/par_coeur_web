import { useAppContainer } from '../../../../core/di/AppContainer'
import { Button } from '../../../../shared/components/Button'
import { useProfile } from '../../../account/presentation/viewmodels/useProfile'
import { SignOutUseCase } from '../../../auth/domain/usecases/SignOutUseCase'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import styles from './HomeScreen.module.css'

// Temporary home behind the sign in, replaced by the list of years later
export function HomeScreen() {
  const user = useCurrentUser()
  const { authRepository } = useAppContainer()
  const profile = useProfile(user.id)

  return (
    <main className={styles.page}>
      <h1 className={styles.title}>Par cœur</h1>
      {profile.username !== '' && <p>Bonjour {profile.username} !</p>}
      <p>Connecté avec {user.email ?? 'un compte sans adresse e-mail'}</p>
      {!user.isEmailVerified && (
        <p className={styles.notice}>
          Adresse pas encore vérifiée : le lien est dans l’e-mail envoyé à l’inscription.
        </p>
      )}
      <Button variant="outlined" onClick={() => void new SignOutUseCase(authRepository).execute()}>
        Se déconnecter
      </Button>
    </main>
  )
}
