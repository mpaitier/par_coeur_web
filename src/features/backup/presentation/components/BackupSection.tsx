import { Button } from '../../../../shared/components/Button'
import {
  SettingsInfo,
  SettingsSection,
} from '../../../settings/presentation/components/SettingsSection'
import sectionStyles from '../../../settings/presentation/components/SettingsSection.module.css'
import { useBackupViewModel } from '../viewmodels/useBackupViewModel'
import { BACKUP_ERROR_MESSAGES } from './backupLabels'
import styles from './BackupSection.module.css'

// Export of everything the user wrote, as a JSON or a ZIP downloaded by the
// browser, like BackupSection.kt
export function BackupSection() {
  const vm = useBackupViewModel()
  const { state } = vm
  return (
    <SettingsSection title="Exporter">
      <SettingsInfo>
        Une copie de tout ce qui a été créé sur ce compte, préparée dans le navigateur puis
        enregistrée dans tes téléchargements.
      </SettingsInfo>
      <div className={styles.choice}>
        <Button
          variant="outlined"
          disabled={vm.isWorking}
          onClick={() => void vm.exportBackup('ZIP')}
        >
          Exporter en ZIP
        </Button>
        <SettingsInfo>
          Un dossier par année et semestre, puis par cours, avec un fichier de définitions et un de
          flashcards par chapitre, et les images envoyées. Contient aussi le JSON pour réimporter.
        </SettingsInfo>
      </div>
      <div className={styles.choice}>
        <Button
          variant="outlined"
          disabled={vm.isWorking}
          onClick={() => void vm.exportBackup('JSON')}
        >
          Exporter en JSON
        </Button>
        <SettingsInfo>
          Un seul fichier, plus léger, qui se réimporte. Les images envoyées n’y sont qu’en lien.
        </SettingsInfo>
      </div>
      {state.exporting !== null && <Working text="Préparation de la sauvegarde…" />}
      {state.exported !== null && (
        <p className={sectionStyles.success} role="status">
          Sauvegarde prête, enregistrée dans tes téléchargements.
        </p>
      )}
      {state.error !== null && (
        <p className={sectionStyles.error} role="alert">
          {BACKUP_ERROR_MESSAGES[state.error]}
        </p>
      )}
    </SettingsSection>
  )
}

function Working({ text }: { readonly text: string }) {
  return (
    <div className={styles.working} role="status">
      <div className={styles.progress} />
      <span>{text}</span>
    </div>
  )
}
