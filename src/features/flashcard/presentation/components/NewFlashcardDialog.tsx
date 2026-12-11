import { useRef, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type { ImageError, ImageInput } from '../../../image/domain/entities/ElementImage'
import { ImageEditor } from '../../../image/presentation/components/ImageEditor'
import { imageErrorMessage } from '../../../image/presentation/components/imageLabels'
import type { SaveOutcome } from '../../../image/presentation/viewmodels/useImageEditing'
import styles from '../../../definition/presentation/components/NewDefinitionDialog.module.css'
import { FlashcardFields } from './FlashcardFields'

interface NewFlashcardDialogProps {
  readonly onAdd: (
    question: string,
    answer: string,
    images: readonly ImageInput[],
  ) => Promise<SaveOutcome>
  // Images the user already sent from the device, for the limit
  readonly uploadedImageCount: number
  readonly onDismiss: () => void
}

// Adds flashcards one after the other, like the definitions. The images go
// with the question and are only sent when the flashcard is added.
export function NewFlashcardDialog({
  onAdd,
  uploadedImageCount,
  onDismiss,
}: NewFlashcardDialogProps) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [images, setImages] = useState<readonly ImageInput[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<ImageError | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const canAdd = !saving && question.trim() !== '' && answer.trim() !== ''
  const sending = saving && images.some((it) => it.kind === 'file')

  const add = async () => {
    if (!canAdd) return
    setSaving(true)
    setError(null)
    const outcome = await onAdd(question, answer, images)
    setSaving(false)
    if (outcome.status === 'FAILED') setError(outcome.error)
    if (outcome.status !== 'SAVED') return
    setAdded(outcome.label)
    setQuestion('')
    setAnswer('')
    setImages([])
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
            {sending ? 'Envoi des images…' : 'Ajouter'}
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
        <ImageEditor
          title="Images de la question"
          images={images}
          onChange={(value) => {
            setImages(value)
            setError(null)
          }}
          uploadedCount={uploadedImageCount}
          disabled={saving}
        />
      </form>
      {error && (
        <p className={styles.error} role="alert">
          {imageErrorMessage(error)}
        </p>
      )}
      {added && (
        <p className={styles.added} role="status">
          « {added} » ajoutée. En ajouter une autre ?
        </p>
      )}
    </Dialog>
  )
}
