import { useState } from 'react'
import { Icon } from '../../../../shared/components/Icon'
import styles from './Images.module.css'

interface ImageThumbProps {
  readonly src: string
  readonly alt: string
  readonly className?: string | undefined
}

// An image cropped to its box, or an icon when it cannot be loaded
export function ImageThumb({ src, alt, className }: ImageThumbProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  const classes = [styles.thumb, className].filter(Boolean).join(' ')
  if (failedSrc === src) {
    return (
      <span className={`${classes} ${styles.broken}`} role="img" aria-label={alt}>
        <Icon name="brokenImage" />
      </span>
    )
  }
  return (
    <img
      className={classes}
      src={src}
      alt={alt}
      loading="lazy"
      referrerPolicy="no-referrer"
      onError={() => setFailedSrc(src)}
    />
  )
}
