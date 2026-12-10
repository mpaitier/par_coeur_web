import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import { FlashcardFields } from './FlashcardFields'

interface EditFlashcardDialogProps {
  readonly question: string
  readonly answer: string
  readonly onConfirm: (question: string, answer: string) => void
  readonly onDismiss: () => void
}

export function EditFlashcardDialog({
  question,
  answer,
  onConfirm,
  onDismiss,
}: EditFlashcardDialogProps) {
  const [draft, setDraft] = useState({ question, answer })
  const canSave = draft.question.trim() !== '' && draft.answer.trim() !== ''
  return (
    <Dialog
      title="Modifier la flashcard"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            Annuler
          </Button>
          <Button
            variant="text"
            disabled={!canSave}
            onClick={() => onConfirm(draft.question, draft.answer)}
          >
            Enregistrer
          </Button>
        </>
      }
    >
      <FlashcardFields
        question={draft.question}
        answer={draft.answer}
        onQuestionChange={(value) => setDraft((d) => ({ ...d, question: value }))}
        onAnswerChange={(value) => setDraft((d) => ({ ...d, answer: value }))}
      />
    </Dialog>
  )
}
