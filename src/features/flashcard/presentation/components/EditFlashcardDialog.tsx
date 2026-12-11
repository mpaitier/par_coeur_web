import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type {
  ElementImage,
  ImageError,
  ImageInput,
} from '../../../image/domain/entities/ElementImage'
import { ImageEditor } from '../../../image/presentation/components/ImageEditor'
import { imageErrorMessage } from '../../../image/presentation/components/imageLabels'
import type { SaveOutcome } from '../../../image/presentation/viewmodels/useImageEditing'
import styles from '../../../definition/presentation/components/NewDefinitionDialog.module.css'
import { FlashcardFields } from './FlashcardFields'

interface EditFlashcardDialogProps {
  readonly question: string
  readonly answer: string
  // When given, the images of the question can be changed too (on the page
  // of the flashcard; the training only fixes a typo)
  readonly imageEditing?: {
    readonly original: readonly ElementImage[]
    readonly uploadedCount: number
  }
  // images is undefined without imageEditing. The dialog stays open when the
  // images fail, with the reason.
  readonly onConfirm: (
    question: string,
    answer: string,
    images: readonly ImageInput[] | undefined,
  ) => Promise<SaveOutcome>
  readonly onDismiss: () => void
}

export function EditFlashcardDialog({
  question,
  answer,
  imageEditing,
  onConfirm,
  onDismiss,
}: EditFlashcardDialogProps) {
  const [draft, setDraft] = useState({ question, answer })
  const [images, setImages] = useState<readonly ImageInput[]>(() =>
    (imageEditing?.original ?? []).map((image) => ({ kind: 'existing', image })),
  )
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<ImageError | null>(null)
  const canSave = !saving && draft.question.trim() !== '' && draft.answer.trim() !== ''
  const sending = saving && images.some((it) => it.kind === 'file')

  const save = async () => {
    if (!canSave) return
    setSaving(true)
    setError(null)
    const outcome = await onConfirm(draft.question, draft.answer, imageEditing ? images : undefined)
    setSaving(false)
    if (outcome.status === 'FAILED') setError(outcome.error)
  }

  return (
    <Dialog
      title="Modifier la flashcard"
      onDismiss={onDismiss}
      actions={
        <>
          <Button variant="text" disabled={saving} onClick={onDismiss}>
            Annuler
          </Button>
          <Button variant="text" disabled={!canSave} onClick={() => void save()}>
            {sending ? 'Envoi des images…' : 'Enregistrer'}
          </Button>
        </>
      }
    >
      <div className={styles.form}>
        <FlashcardFields
          question={draft.question}
          answer={draft.answer}
          onQuestionChange={(value) => setDraft((d) => ({ ...d, question: value }))}
          onAnswerChange={(value) => setDraft((d) => ({ ...d, answer: value }))}
        />
        {imageEditing && (
          <ImageEditor
            title="Images de la question"
            images={images}
            onChange={(value) => {
              setImages(value)
              setError(null)
            }}
            uploadedCount={imageEditing.uploadedCount}
            original={imageEditing.original}
            disabled={saving}
          />
        )}
        {error && (
          <p className={styles.error} role="alert">
            {imageErrorMessage(error)}
          </p>
        )}
      </div>
    </Dialog>
  )
}
