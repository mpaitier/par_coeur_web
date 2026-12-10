import { useTheme } from '../../../../core/theme/theme'
import { THEME_MODES, type ThemeMode } from '../../domain/entities/ThemeMode'
import { SettingsInfo, SettingsSection } from './SettingsSection'
import styles from './SettingsSection.module.css'

const LABELS: Record<ThemeMode, string> = {
  SYSTEM: 'Comme l’appareil',
  LIGHT: 'Clair',
  DARK: 'Sombre',
}

// The theme of the site, kept in this browser
export function AppearanceTab() {
  const { mode, setMode } = useTheme()
  return (
    <SettingsSection title="Thème">
      <fieldset className={styles.choices} aria-label="Thème">
        {THEME_MODES.map((value) => (
          <label key={value} className={styles.choice}>
            <input
              type="radio"
              name="theme"
              checked={mode === value}
              onChange={() => setMode(value)}
            />
            {LABELS[value]}
          </label>
        ))}
      </fieldset>
      <SettingsInfo>
        Enregistré dans ce navigateur. Dans un cours, les couleurs suivent celle du cours.
      </SettingsInfo>
    </SettingsSection>
  )
}
