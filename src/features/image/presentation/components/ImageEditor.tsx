import { useEffect, useRef, useState } from 'react'
import { Button } from '../../../../shared/components/Button'
import { Icon } from '../../../../shared/components/Icon'
import { IconButton } from '../../../../shared/components/IconButton'
import {
  linkImage,
  MAX_IMAGES_PER_ELEMENT,
  type ElementImage,
  type ImageInput,
} from '../../domain/entities/ElementImage'
import {
  isStorageFull,
  isWeekReached,
  leftThisWeek,
  MAX_SENT_PER_WEEK,
  quotaAfterSave,
  roomInQuota,
  type ImageQuota,
} from '../../domain/entities/ImageQuota'
import { ImageHostingInfoButton } from './ImageHostingInfo'
import { ImageLinkDialog } from './ImageLinkDialog'
import { STORAGE_FULL_MESSAGE, WEEK_REACHED_MESSAGE } from './imageLabels'
import { ImageThumb } from './ImageThumb'
import styles from './Images.module.css'

interface ImageEditorProps {
  readonly images: readonly ImageInput[]
  readonly onChange: (images: readonly ImageInput[]) => void
  // Where the user stands before this editor is saved
  readonly quota: ImageQuota
  // Images of the element when the editor opened, empty for a new element
  readonly original?: readonly ElementImage[]
  readonly title?: string
  readonly disabled?: boolean
}

// Local address of a picked file, to show it before it is sent (none in the tests)
const previewUrlOf = (file: Blob): string =>
  typeof URL.createObjectURL === 'function' ? URL.createObjectURL(file) : ''

const srcOf = (input: ImageInput): string =>
  input.kind === 'existing' ? input.image.url : input.previewUrl

// The images of an element being written, like ImageEditorSection.kt:
// thumbnails that can be removed, and two buttons to add one from a link or
// from the device. The files are only sent when the element is saved.
export function ImageEditor({
  images,
  onChange,
  quota,
  original = [],
  title = 'Images',
  disabled = false,
}: ImageEditorProps) {
  const fileInput = useRef<HTMLInputElement>(null)
  const [linking, setLinking] = useState(false)
  // Local addresses created here, released when the editor closes
  const previews = useRef<string[]>([])
  useEffect(() => {
    const created = previews.current
    return () => {
      for (const url of created) URL.revokeObjectURL(url)
    }
  }, [])

  const quotaAfter = quotaAfterSave(quota, original, images)
  const isFull = images.length >= MAX_IMAGES_PER_ELEMENT

  const addFiles = (files: FileList | null) => {
    if (!files) return
    const room = Math.min(MAX_IMAGES_PER_ELEMENT - images.length, roomInQuota(quotaAfter))
    const added = [...files].slice(0, Math.max(room, 0)).map((file): ImageInput => {
      const previewUrl = previewUrlOf(file)
      if (previewUrl !== '') previews.current.push(previewUrl)
      return { kind: 'file', file, previewUrl }
    })
    if (added.length > 0) onChange([...images, ...added])
  }

  let hint = `Préfère les liens quand l’image existe en ligne : ils ne comptent pas dans la limite. Depuis l’appareil, encore ${leftThisWeek(quotaAfter)} sur ${MAX_SENT_PER_WEEK} cette semaine.`
  if (isFull) hint = `${MAX_IMAGES_PER_ELEMENT} images au maximum par élément.`
  else if (isStorageFull(quotaAfter)) hint = STORAGE_FULL_MESSAGE
  else if (isWeekReached(quotaAfter)) hint = WEEK_REACHED_MESSAGE

  return (
    <section className={styles.editor} aria-label={title}>
      <div className={styles.editorHeader}>
        <span className={styles.editorTitle}>{title}</span>
        {images.length > 0 && (
          <span className={styles.count}>
            {images.length} / {MAX_IMAGES_PER_ELEMENT}
          </span>
        )}
      </div>
      {images.length > 0 && (
        <ul className={styles.editorList}>
          {images.map((image, index) => (
            <li key={`${index}-${srcOf(image)}`} className={styles.editorItem}>
              <ImageThumb src={srcOf(image)} alt={`Image ${index + 1}`} />
              {!disabled && (
                <IconButton
                  icon="close"
                  label={`Retirer l’image ${index + 1}`}
                  className={styles.remove}
                  onClick={() => onChange(images.filter((_, i) => i !== index))}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      <div className={styles.addButtons}>
        <Button variant="outlined" disabled={disabled || isFull} onClick={() => setLinking(true)}>
          <Icon name="link" size={18} />
          Ajouter par lien
        </Button>
        <Button
          variant="outlined"
          disabled={disabled || isFull || roomInQuota(quotaAfter) === 0}
          onClick={() => fileInput.current?.click()}
        >
          <Icon name="addPhoto" size={18} />
          Ajouter depuis l’appareil
        </Button>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          multiple
          hidden
          aria-label="Choisir des images sur l’appareil"
          onChange={(event) => {
            addFiles(event.target.files)
            // The same file can be picked again after being removed
            event.target.value = ''
          }}
        />
      </div>
      <div className={styles.hintRow}>
        <p className={styles.hint}>{hint}</p>
        <ImageHostingInfoButton />
      </div>
      {linking && (
        <ImageLinkDialog
          onConfirm={(url) => {
            setLinking(false)
            onChange([...images, { kind: 'existing', image: linkImage(url) }])
          }}
          onDismiss={() => setLinking(false)}
        />
      )}
    </section>
  )
}
