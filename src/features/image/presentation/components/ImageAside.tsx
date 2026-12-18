import { useState } from 'react'
import type { ElementImage } from '../../domain/entities/ElementImage'
import { ImageThumb } from './ImageThumb'
import { ImageViewer } from './ImageViewer'
import styles from './Images.module.css'

// The images of a flashcard shown large in the free space beside the card, on
// wide screens only (the card keeps its gallery on the others). Each one is
// whole in its box; a click opens it in the viewer.
export function ImageAside({ images }: { readonly images: readonly ElementImage[] }) {
  const [opened, setOpened] = useState<number | null>(null)
  if (images.length === 0) return null
  return (
    <aside className={styles.aside} aria-label="Images en grand">
      {images.map((image, index) => (
        <button
          key={`${index}-${image.url}`}
          type="button"
          className={styles.galleryButton}
          aria-label={`Ouvrir l’image ${index + 1} en grand`}
          onClick={() => setOpened(index)}
        >
          <ImageThumb src={image.url} alt={`Image ${index + 1}`} className={styles.asideImage} />
        </button>
      ))}
      {opened !== null && (
        <ImageViewer
          images={images}
          initialIndex={Math.min(opened, images.length - 1)}
          onDismiss={() => setOpened(null)}
        />
      )}
    </aside>
  )
}
