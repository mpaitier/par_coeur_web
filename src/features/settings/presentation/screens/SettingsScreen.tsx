import type { ReactNode } from 'react'
import { useSearchParams } from 'react-router'
import { TopBar } from '../../../../shared/components/TopBar'
import { AccountTab } from '../../../account/presentation/components/AccountTab'
import { ProfileTab } from '../../../account/presentation/components/ProfileTab'
import { BackupSection } from '../../../backup/presentation/components/BackupSection'
import { HelpTab } from '../../../feedback/presentation/components/HelpTab'
import { PrivacyTab } from '../../../moderation/presentation/components/PrivacyTab'
import { AppearanceTab } from '../components/AppearanceTab'
import styles from './SettingsScreen.module.css'

// Three tabs, each grouping parts that keep their own title, like
// SettingsScreen.kt. The notifications part of the app is left out: reminders
// and vibrations only exist on the phone.
const TABS = [
  { id: 'preferences', label: 'Préférences' },
  { id: 'account', label: 'Compte' },
  { id: 'help', label: 'Aide' },
] as const
type Tab = (typeof TABS)[number]['id']

// Addresses of the four tabs used before, still opened at the right place
const FORMER_TABS: Readonly<Record<string, Tab>> = {
  appearance: 'preferences',
  profile: 'account',
  privacy: 'help',
}

const tabOf = (param: string | null): Tab =>
  TABS.find((it) => it.id === param)?.id ??
  (param === null ? undefined : FORMER_TABS[param]) ??
  'preferences'

// The tab is in the address
export function SettingsScreen() {
  const [params, setParams] = useSearchParams()
  const tab = tabOf(params.get('tab'))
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
              setParams(it.id === 'preferences' ? {} : { tab: it.id }, { replace: true })
            }
          >
            {it.label}
          </button>
        ))}
      </div>
      <main className={styles.content} role="tabpanel" aria-label={label}>
        {tab === 'preferences' && (
          <SettingsPart title="Apparence" first>
            <AppearanceTab />
          </SettingsPart>
        )}
        {tab === 'account' && (
          <>
            <SettingsPart title="Profil" first>
              <ProfileTab />
            </SettingsPart>
            <SettingsPart title="Sauvegarde">
              <BackupSection />
            </SettingsPart>
            <SettingsPart title="Compte">
              <AccountTab />
            </SettingsPart>
          </>
        )}
        {tab === 'help' && (
          <>
            <SettingsPart title="Aide" first>
              <HelpTab />
            </SettingsPart>
            <SettingsPart title="Confidentialité">
              <PrivacyTab />
            </SettingsPart>
          </>
        )}
      </main>
    </>
  )
}

// One part of a tab, under its title, separated from the previous one by a
// line across the page, like SettingsPartTitle.kt
function SettingsPart({
  title,
  first = false,
  children,
}: {
  readonly title: string
  readonly first?: boolean
  readonly children: ReactNode
}) {
  return (
    <div className={first ? styles.part : `${styles.part} ${styles.divided}`}>
      <h2 className={styles.partTitle}>{title}</h2>
      {children}
    </div>
  )
}
