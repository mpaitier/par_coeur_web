import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import {
  EXPORT_FORMATS,
  TRANSFER_KINDS,
  type ExportFormat,
  type TransferKind,
} from '../../domain/entities/TermList'
import {
  useTermExportViewModel,
  type ExportError,
  type ExportTarget,
} from '../viewmodels/useTermExportViewModel'
import styles from './TermExportDialog.module.css'
import { FORMAT_INFOS, FORMAT_LABELS, KIND_LABELS } from './transferLabels'

const errorMessage = (error: ExportError, kind: TransferKind): string => {
  switch (error) {
    case 'EMPTY':
      return kind === 'DEFINITIONS'
        ? 'Aucune définition à exporter.'
        : 'Aucune flashcard à exporter.'
    case 'FILE':
      return 'L’export n’a pas pu être préparé.'
    case 'COPY':
      return 'Le navigateur n’a pas permis de copier la liste.'
  }
}

// Export of the definitions or the flashcards of a chapter or a course, like
// TermExportDialog.kt. The file is downloaded; the list of a chapter can also
// be copied, to paste it in Quizlet for example.
export function TermExportDialog({
  target,
  initialKind,
  onDismiss,
}: {
  readonly target: ExportTarget
  readonly initialKind: TransferKind
  readonly onDismiss: () => void
}) {
  const user = useCurrentUser()
  const vm = useTermExportViewModel(user.id, target)
  const [kind, setKind] = useState<TransferKind>(initialKind)
  const [format, setFormat] = useState<ExportFormat>('CSV')
  const isChapter = target.kind === 'chapter'
  const { state } = vm

  return (
    <Dialog
      title={isChapter ? 'Exporter le chapitre' : 'Exporter le cours'}
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          {isChapter && (
            <Button
              variant="text"
              disabled={state.isWorking}
              onClick={() => void vm.copy(kind, format)}
            >
              Copier le texte
            </Button>
          )}
          <Button
            variant="text"
            disabled={state.isWorking}
            onClick={() =>
              void vm.download(kind, format).then((done) => {
                if (done) onDismiss()
              })
            }
          >
            Télécharger
          </Button>
        </>
      }
    >
      <div className={styles.chips} role="radiogroup" aria-label="Contenu">
        {TRANSFER_KINDS.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            className={styles.chip}
            aria-checked={kind === option}
            onClick={() => {
              setKind(option)
              vm.clearMessage()
            }}
          >
            {KIND_LABELS[option]}
          </button>
        ))}
      </div>
      <div className={styles.chips} role="radiogroup" aria-label="Format">
        {EXPORT_FORMATS.map((option) => (
          <button
            key={option}
            type="button"
            role="radio"
            className={styles.chip}
            aria-checked={format === option}
            onClick={() => {
              setFormat(option)
              vm.clearMessage()
            }}
          >
            {FORMAT_LABELS[option]}
          </button>
        ))}
      </div>
      <p className={styles.info}>{FORMAT_INFOS[format]}</p>
      <p className={styles.info}>
        {isChapter
          ? 'Les images et la progression ne sont pas exportées. « Copier le texte » met la liste dans le presse-papiers, pour la coller ailleurs.'
          : 'Un ZIP avec un fichier par chapitre. Les images et la progression ne sont pas exportées.'}
      </p>
      {state.copied && (
        <p className={styles.success} role="status">
          Liste copiée.
        </p>
      )}
      {state.error !== null && (
        <p className={styles.error} role="alert">
          {errorMessage(state.error, kind)}
        </p>
      )}
    </Dialog>
  )
}
