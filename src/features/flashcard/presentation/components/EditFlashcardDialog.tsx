import { useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type {
  ElementImage,
  ImageError,
  ImageInput,
} from '../../../image/domain/entities/ElementImage'
import type { ImageQuota } from '../../../image/domain/entities/ImageQuota'
import { ImageEditor } from '../../../image/presentation/components/ImageEditor'
import { imageErrorMessage } from '../../../image/presentation/components/imageLabels'
import type { SaveOutcome } from '../../../image/presentation/viewmodels/useImageEditing'
import styles from '../../../definition/presentation/components/NewDefinitionDialog.module.css'
import { usesAdvancedEdition } from '../../domain/usecases/FlashcardUseCases'
import { FLASHCARD_DIALOG_WIDTH, type FlashcardDraft } from '../viewmodels/flashcardDraft'
import { FlashcardFields } from './FlashcardFields'

interface EditFlashcardDialogProps {
  readonly flashcard: FlashcardDraft
  // When given, the images of the question can be changed too (on the page
  // of the flashcard; the training only fixes a typo)
  readonly imageEditing?: {
    readonly original: readonly ElementImage[]
    readonly quota: ImageQuota
  }
  // images is undefined without imageEditing. The dialog stays open when the
  // images fail, with the reason.
  readonly onConfirm: (
    draft: FlashcardDraft,
    images: readonly ImageInput[] | undefined,
  ) => Promise<SaveOutcome>
  readonly onDismiss: () => void
}

// Opens in Avancé when the flashcard uses it (see usesAdvancedEdition)
export function EditFlashcardDialog({
  flashcard,
  imageEditing,
  onConfirm,
  onDismiss,
}: EditFlashcardDialogProps) {
  const [draft, setDraft] = useState(flashcard)
  const [advanced, setAdvanced] = useState(() => usesAdvancedEdition(flashcard))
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
    const outcome = await onConfirm(draft, imageEditing ? images : undefined)
    setSaving(false)
    if (outcome.status === 'FAILED') setError(outcome.error)
  }

  return (
    <Dialog
      title="Modifier la flashcard"
      onDismiss={onDismiss}
      resizable
      initialWidth={FLASHCARD_DIALOG_WIDTH}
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
          draft={draft}
          onChange={setDraft}
          advanced={advanced}
          onAdvancedChange={setAdvanced}
        />
        {imageEditing && (
          <ImageEditor
            title="Images de la question"
            images={images}
            onChange={(value) => {
              setImages(value)
              setError(null)
            }}
            quota={imageEditing.quota}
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
