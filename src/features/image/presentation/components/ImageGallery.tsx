import { useState } from 'react'
import type { ElementImage } from '../../domain/entities/ElementImage'
import { ImageThumb } from './ImageThumb'
import { ImageViewer } from './ImageViewer'
import styles from './Images.module.css'

interface ImageGalleryProps {
  readonly images: readonly ElementImage[]
  // Smaller thumbnails, inside a flashcard
  readonly small?: boolean
}

// The images of a definition or of a flashcard question, in a row that
// scrolls sideways. Each one is shown whole in its box, never cropped. A
// click opens the image in full screen. Same as ImageGallery.kt.
export function ImageGallery({ images, small = false }: ImageGalleryProps) {
  const [opened, setOpened] = useState<number | null>(null)
  if (images.length === 0) return null
  const thumbClass = small ? styles.galleryThumbSmall : styles.galleryThumb

  return (
    <>
      <ul className={styles.gallery} aria-label="Images">
        {images.map((image, index) => (
          <li key={`${index}-${image.url}`}>
            <button
              type="button"
              className={styles.galleryButton}
              aria-label={`Agrandir l’image ${index + 1}`}
              onClick={() => setOpened(index)}
            >
              <ImageThumb src={image.url} alt={`Image ${index + 1}`} className={thumbClass} />
            </button>
          </li>
        ))}
      </ul>
      {opened !== null && (
        <ImageViewer
          images={images}
          initialIndex={Math.min(opened, images.length - 1)}
          onDismiss={() => setOpened(null)}
        />
      )}
    </>
  )
}
