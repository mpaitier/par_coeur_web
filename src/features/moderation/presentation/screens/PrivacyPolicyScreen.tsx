import { privacyTabPath, Routes } from '../../../../navigation/routes'
import { MarkdownText } from '../../../../shared/components/markdown/MarkdownText'
import { TopBar } from '../../../../shared/components/TopBar'
import { useSession } from '../../../auth/presentation/viewmodels/session'
import privacyPolicy from '../components/privacyPolicy.md?raw'
import styles from './TermsScreen.module.css'

// The text without its "# Politique de confidentialité" line: the bar shows
// the title
const POLICY = privacyPolicy.replace(/^# .*\n+/, '')

// The privacy policy, a copy of docs/confidentialite.md of the Android
// repository. Readable without being signed in, for the Play Store and for
// anyone who wants to read it before creating an account.
export function PrivacyPolicyScreen() {
  const session = useSession()
  return (
    <>
      <TopBar
        title="Politique de confidentialité"
        backTo={session.status === 'SIGNED_IN' ? privacyTabPath : Routes.signIn}
      />
      <main className={styles.content}>
        <MarkdownText markdown={POLICY} />
      </main>
    </>
  )
}
