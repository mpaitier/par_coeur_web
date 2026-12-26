import { useRef, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Dialog } from '../../../../shared/components/Dialog'
import type { ImageError, ImageInput } from '../../../image/domain/entities/ElementImage'
import type { ImageQuota } from '../../../image/domain/entities/ImageQuota'
import { ImageEditor } from '../../../image/presentation/components/ImageEditor'
import { imageErrorMessage } from '../../../image/presentation/components/imageLabels'
import type { SaveOutcome } from '../../../image/presentation/viewmodels/useImageEditing'
import styles from './NewDefinitionDialog.module.css'
import { DefinitionFields } from './DefinitionFields'

// Width of the window when it opens, in pixels, within the screen
const DIALOG_WIDTH = 860

interface NewDefinitionDialogProps {
  readonly onAdd: (
    term: string,
    content: string,
    images: readonly ImageInput[],
  ) => Promise<SaveOutcome>
  // What the user can still add, for the limits
  readonly imageQuota: ImageQuota
  readonly onDismiss: () => void
}

// Adds definitions one after the other: after each one the fields are emptied
// and "« Diode » ajoutée" is shown, like "En ajouter une autre ?" on Android.
// The picked images are only sent when the definition is added.
export function NewDefinitionDialog({ onAdd, imageQuota, onDismiss }: NewDefinitionDialogProps) {
  const [term, setTerm] = useState('')
  const [content, setContent] = useState('')
  const [images, setImages] = useState<readonly ImageInput[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<ImageError | null>(null)
  const [added, setAdded] = useState<string | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const canAdd = !saving && term.trim() !== '' && content.trim() !== ''
  const sending = saving && images.some((it) => it.kind === 'file')

  const add = async () => {
    if (!canAdd) return
    setSaving(true)
    setError(null)
    const outcome = await onAdd(term, content, images)
    setSaving(false)
    if (outcome.status === 'FAILED') setError(outcome.error)
    if (outcome.status !== 'SAVED') return
    setAdded(outcome.label)
    setTerm('')
    setContent('')
    setImages([])
    form.current?.querySelector('input')?.focus()
  }

  return (
    <Dialog
      title="Nouvelle définition"
      onDismiss={onDismiss}
      resizable
      initialWidth={DIALOG_WIDTH}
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
        <DefinitionFields
          term={term}
          content={content}
          onTermChange={(value) => {
            setTerm(value)
            setAdded(null)
          }}
          onContentChange={setContent}
        />
        <ImageEditor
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
