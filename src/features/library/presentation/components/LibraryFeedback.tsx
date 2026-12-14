import type { LibraryMessage } from '../viewmodels/libraryMessage'
import styles from './LibraryFeedback.module.css'

// Result of the last copy, report or block, like LibraryFeedback.kt
export function LibraryFeedback({ message }: { readonly message: LibraryMessage | null }) {
  switch (message?.kind) {
    case undefined:
      return null
    case 'COPIED':
      return (
        <p className={styles.success} role="status">
          {message.target === '' ? 'Cours ajouté' : `Ajouté à « ${message.target} »`}
        </p>
      )
    case 'COPY_FAILED':
      return (
        <p className={styles.error} role="alert">
          La copie a échoué. Vérifier la connexion puis réessayer.
        </p>
      )
    case 'REPORTED':
      return (
        <p className={styles.success} role="status">
          Signalement envoyé, merci.
        </p>
      )
    case 'REPORT_FAILED':
      return (
        <p className={styles.error} role="alert">
          Le signalement n’a pas pu être envoyé.
        </p>
      )
    case 'BLOCKED':
      return (
        <p className={styles.success} role="status">
          {message.username} est bloqué, ses contenus n’apparaissent plus.
        </p>
      )
  }
}
