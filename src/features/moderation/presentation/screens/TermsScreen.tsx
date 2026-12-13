import { TopBar } from '../../../../shared/components/TopBar'
import { privacyTabPath } from '../../../../navigation/routes'
import { TermsText } from '../components/TermsText'
import styles from './TermsScreen.module.css'

// The terms of use already accepted, opened from the privacy tab of the
// settings, like TermsScreen.kt
export function TermsScreen() {
  return (
    <>
      <TopBar title="Conditions d’utilisation" backTo={privacyTabPath} />
      <main className={styles.content}>
        <TermsText />
      </main>
    </>
  )
}
