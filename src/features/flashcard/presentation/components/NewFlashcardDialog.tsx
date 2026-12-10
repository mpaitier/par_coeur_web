import { useRef, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import styles from '../../../definition/presentation/components/NewDefinitionDialog.module.css'
import { FlashcardFields } from './FlashcardFields'

interface NewFlashcardDialogProps {
  // Resolves with the saved question, null when nothing was saved
  readonly onAdd: (question: string, answer: string) => Promise<string | null>
  readonly onDismiss: () => void
}

// Adds flashcards one after the other, like the definitions
export function NewFlashcardDialog({ onAdd, onDismiss }: NewFlashcardDialogProps) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [added, setAdded] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const canAdd = question.trim() !== '' && answer.trim() !== ''

  const add = async () => {
    if (!canAdd) return
    const saved = await onAdd(question, answer)
    if (saved === null) return
    setAdded(saved)
    setQuestion('')
    setAnswer('')
    form.current?.querySelector('textarea')?.focus()
  }

  return (
    <Dialog
      title="Nouvelle flashcard"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" onClick={onDismiss}>
            {added ? 'Terminer' : 'Annuler'}
          </Button>
          <Button variant="text" disabled={!canAdd} onClick={() => void add()}>
            Ajouter
          </Button>
        </>
      }
    >
      <form
        ref={form}
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault()
          void add()
        }}
      >
        <FlashcardFields
          question={question}
          answer={answer}
          onQuestionChange={(value) => {
            setQuestion(value)
            setAdded(null)
          }}
          onAnswerChange={setAnswer}
        />
      </form>
      {added && (
        <p className={styles.added} role="status">
          « {added} » ajoutée. En ajouter une autre ?
        </p>
      )}
    </Dialog>
  )
}
