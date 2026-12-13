import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { TextArea } from '../../../../shared/components/TextArea'
import {
  MAX_REPORT_COMMENT_LENGTH,
  REPORT_REASONS,
  type ReportReason,
  type ReportTarget,
} from '../../domain/entities/Report'
import { canSendReport } from '../../domain/usecases/ReportUseCases'
import styles from './ReportDialog.module.css'
import { REASON_LABELS } from './reportLabels'

interface ReportDialogProps {
  readonly target: ReportTarget
  // Title of the result, or username of its author, shown under the title
  readonly subject: string
  readonly onConfirm: (reason: ReportReason, comment: string) => void
  readonly onDismiss: () => void
}

// Asks why a library result or its author is reported, like ReportDialog.kt
export function ReportDialog({ target, subject, onConfirm, onDismiss }: ReportDialogProps) {
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [comment, setComment] = useState('')
  // OTHER says nothing on its own: it needs a comment
  const commentRequired = reason === 'OTHER'
  return (
    <Dialog
      title={target === 'CONTENT' ? 'Signaler ce contenu' : 'Signaler cet auteur'}
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button
            variant="text"
            disabled={!canSendReport(reason, comment)}
            onClick={() => {
              if (reason) onConfirm(reason, comment)
            }}
          >
            Signaler
          </Button>
        </>
      }
    >
      <p className={styles.subject}>{subject}</p>
      <fieldset className={styles.reasons}>
        <legend className={styles.question}>Qu’est-ce qui ne va pas ?</legend>
        {REPORT_REASONS.map((option) => (
          <label key={option} className={styles.reason}>
            <input
              type="radio"
              name="report-reason"
              checked={reason === option}
              onChange={() => setReason(option)}
            />
            {REASON_LABELS[option]}
          </label>
        ))}
      </fieldset>
      <div>
        <TextArea
          label={commentRequired ? 'Explique en quelques mots' : 'Précisions (facultatif)'}
          rows={3}
          maxLength={MAX_REPORT_COMMENT_LENGTH}
          value={comment}
          onChange={setComment}
        />
        <p className={styles.counter} aria-hidden="true">
          {comment.length} / {MAX_REPORT_COMMENT_LENGTH}
        </p>
      </div>
      <p className={styles.info}>
        Le signalement est anonyme pour l’auteur. Il sera lu et le contenu retiré s’il ne respecte
        pas les conditions d’utilisation.
      </p>
    </Dialog>
  )
}
