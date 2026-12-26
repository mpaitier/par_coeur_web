import { useRef, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type { ImageError, ImageInput } from '../../../image/domain/entities/ElementImage'
import type { ImageQuota } from '../../../image/domain/entities/ImageQuota'
import { ImageEditor } from '../../../image/presentation/components/ImageEditor'
import { imageErrorMessage } from '../../../image/presentation/components/imageLabels'
import type { SaveOutcome } from '../../../image/presentation/viewmodels/useImageEditing'
import styles from '../../../definition/presentation/components/NewDefinitionDialog.module.css'
import {
  EMPTY_DRAFT,
  FLASHCARD_DIALOG_WIDTH,
  type FlashcardDraft,
} from '../viewmodels/flashcardDraft'
import { FlashcardFields } from './FlashcardFields'

interface NewFlashcardDialogProps {
  readonly onAdd: (draft: FlashcardDraft, images: readonly ImageInput[]) => Promise<SaveOutcome>
  // What the user can still add, for the limits
  readonly imageQuota: ImageQuota
  readonly onDismiss: () => void
}

// Adds flashcards one after the other, like the definitions. The images go
// with the question and are only sent when the flashcard is added. It opens
// in Simple; the mode chosen stays for the next flashcards until it closes.
// In Avancé, a switch keeps the answer template for the next flashcard.
export function NewFlashcardDialog({ onAdd, imageQuota, onDismiss }: NewFlashcardDialogProps) {
  const [draft, setDraft] = useState(EMPTY_DRAFT)
  const [advanced, setAdvanced] = useState(false)
  const [keepTemplate, setKeepTemplate] = useState(false)
  const [images, setImages] = useState<readonly ImageInput[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<ImageError | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const canAdd = !saving && draft.question.trim() !== '' && draft.answer.trim() !== ''
  const sending = saving && images.some((it) => it.kind === 'file')

  const add = async () => {
    if (!canAdd) return
    setSaving(true)
    setError(null)
    const outcome = await onAdd(draft, images)
    setSaving(false)
    if (outcome.status === 'FAILED') setError(outcome.error)
    if (outcome.status !== 'SAVED') return
    setAdded(outcome.label)
    setDraft(
      advanced && keepTemplate
        ? { ...EMPTY_DRAFT, answerTemplate: draft.answerTemplate }
        : EMPTY_DRAFT,
    )
    setImages([])
    form.current?.querySelector('textarea')?.focus()
  }

  return (
    <Dialog
      title="Nouvelle flashcard"
      onDismiss={onDismiss}
      resizable
      initialWidth={FLASHCARD_DIALOG_WIDTH}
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
          draft={draft}
          onChange={(value) => {
            if (value.question !== draft.question) setAdded(null)
            setDraft(value)
          }}
          advanced={advanced}
          onAdvancedChange={setAdvanced}
          keepTemplate={{ checked: keepTemplate, onChange: setKeepTemplate }}
        />
        <ImageEditor
          title="Images de la question"
          images={images}
          onChange={(value) => {
            setImages(value)
            setError(null)
          }}
          quota={imageQuota}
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
