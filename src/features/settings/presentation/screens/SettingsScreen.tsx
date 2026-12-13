import { useSearchParams } from 'react-router'
import { TopBar } from '../../../../shared/components/TopBar'
import { AccountTab } from '../../../account/presentation/components/AccountTab'
import { ProfileTab } from '../../../account/presentation/components/ProfileTab'
import { PrivacyTab } from '../../../moderation/presentation/components/PrivacyTab'
import { AppearanceTab } from '../components/AppearanceTab'
import styles from './SettingsScreen.module.css'

// The notifications tab of the app is left out: reminders and vibrations
// only exist on the phone
const TABS = [
  { id: 'appearance', label: 'Apparence' },
  { id: 'profile', label: 'Profil' },
  { id: 'privacy', label: 'Confidentialité' },
  { id: 'account', label: 'Compte' },
] as const
type Tab = (typeof TABS)[number]['id']

// One tab per subject, like SettingsScreen.kt. The tab is in the address.
export function SettingsScreen() {
  const [params, setParams] = useSearchParams()
  const tab: Tab = TABS.find((it) => it.id === params.get('tab'))?.id ?? 'appearance'
  const label = TABS.find((it) => it.id === tab)?.label ?? ''
  return (
    <>
      <TopBar title="Paramètres" />
      <div className={styles.tabs} role="tablist" aria-label="Paramètres">
        {TABS.map((it) => (
          <button
            key={it.id}
            type="button"
            role="tab"
            className={styles.tab}
            aria-selected={tab === it.id}
            onClick={() =>
              setParams(it.id === 'appearance' ? {} : { tab: it.id }, { replace: true })
            }
          >
            {it.label}
          </button>
        ))}
      </div>
      <main className={styles.content} role="tabpanel" aria-label={label}>
        {tab === 'appearance' && <AppearanceTab />}
        {tab === 'profile' && <ProfileTab />}
        {tab === 'privacy' && <PrivacyTab />}
        {tab === 'account' && <AccountTab />}
      </main>
    </>
  )
}
