import { useRef } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import {
  SettingsInfo,
  SettingsSection,
} from '../../../settings/presentation/components/SettingsSection'
import sectionStyles from '../../../settings/presentation/components/SettingsSection.module.css'
import { useBackupViewModel } from '../viewmodels/useBackupViewModel'
import { BACKUP_ERROR_MESSAGES, backupCounts, linkedImagesLabel } from './backupLabels'
import styles from './BackupSection.module.css'

// Export of everything the user wrote, as a JSON or a ZIP downloaded by the
// browser, and import of such a file next to the existing data, like
// BackupSection.kt
export function BackupSection() {
  const vm = useBackupViewModel()
  const { state } = vm
  const fileInput = useRef<HTMLInputElement>(null)
  return (
    <>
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
            Un dossier par année et semestre, puis par cours, avec un fichier de définitions et un
            de flashcards par chapitre, et les images envoyées. Contient aussi le JSON pour
            réimporter.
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
      </SettingsSection>
      <SettingsSection title="Importer">
        <SettingsInfo>
          Ajoute le contenu d’une sauvegarde (ZIP ou JSON, faite sur le site ou dans l’app) au
          compte, avec la progression. Rien n’est remplacé ni supprimé, et les cours importés ne
          sont pas publiés dans la librairie.
        </SettingsInfo>
        <Button
          variant="outlined"
          disabled={vm.isWorking}
          onClick={() => fileInput.current?.click()}
        >
          Choisir un fichier
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept=".zip,.json,application/zip,application/json"
          hidden
          aria-label="Choisir une sauvegarde"
          onChange={(event) => {
            const file = event.target.files?.[0]
            // The same file can be picked again
            event.target.value = ''
            if (file) void vm.pickFile(file)
          }}
        />
        {state.reading && <Working text="Lecture du fichier…" />}
        {state.importing && <Working text="Import en cours, garde cette page ouverte…" />}
        {state.imported !== null && (
          <p className={sectionStyles.success} role="status">
            Import terminé : {backupCounts(state.imported)}.
            {state.imported.linkedImages > 0 &&
              ` ${linkedImagesLabel(state.imported.linkedImages)}`}
          </p>
        )}
      </SettingsSection>
      {state.error !== null && (
        <p className={sectionStyles.error} role="alert">
          {BACKUP_ERROR_MESSAGES[state.error]}
        </p>
      )}
      {state.pending !== null && (
        <Dialog
          title="Importer cette sauvegarde ?"
          onDismiss={vm.cancelImport}
          actions={
            <>
              <Button variant="text" onClick={vm.cancelImport}>
                Annuler
              </Button>
              <Button variant="text" onClick={() => void vm.confirmImport()}>
                Importer
              </Button>
            </>
          }
        >
          <p className={sectionStyles.value}>Ces éléments seront ajoutés à ceux déjà présents :</p>
          <p className={sectionStyles.value}>
            {backupCounts({
              courses: state.pending.courses.length,
              chapters: state.pending.chapters.length,
              definitions: state.pending.definitions.length,
              flashcards: state.pending.flashcards.length,
              deadlines: state.pending.deadlines.length,
            })}
          </p>
          {state.pending.imageFiles.size > 0 && (
            <SettingsInfo>
              Les images du ZIP sont envoyées à nouveau tant que la limite d’images de la semaine
              n’est pas atteinte. Les autres restent en lien vers leur ancienne adresse.
            </SettingsInfo>
          )}
        </Dialog>
      )}
    </>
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
