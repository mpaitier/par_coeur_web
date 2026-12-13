import { AppLogo } from '../../../../shared/components/AppLogo'
import { Button } from '../../../../shared/components/Button'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { TermsText } from '../components/TermsText'
import { useTermsAcceptanceViewModel } from '../viewmodels/useTermsAcceptanceViewModel'
import styles from './TermsAcceptanceScreen.module.css'

// Shown before anything else to a new account, and to everyone when the terms
// change, like TermsAcceptanceScreen.kt. It cannot be skipped: the only ways
// out are to accept or to sign out.
export function TermsAcceptanceScreen() {
  const user = useCurrentUser()
  const vm = useTermsAcceptanceViewModel(user.id)
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.text}>
          <AppLogo size={56} />
          <h1 className={styles.title}>Conditions d’utilisation</h1>
          <p className={styles.intro}>
            Pour utiliser Par cœur, il faut accepter ses conditions d’utilisation. Elles disent
            surtout ce qu’on peut partager dans la librairie et ce qui arrive aux contenus signalés.
          </p>
          <TermsText />
        </div>
        {/* The buttons stay visible while the text scrolls */}
        <div className={styles.buttons}>
          <Button fullWidth onClick={vm.accept}>
            J’accepte
          </Button>
          <Button variant="text" fullWidth onClick={vm.signOut}>
            Se déconnecter
          </Button>
        </div>
      </div>
    </main>
  )
}
