import type { ReactNode } from 'react'
import styles from './BigFlashcard.module.css'

interface BigFlashcardProps {
  readonly flipped: boolean
  readonly front: ReactNode
  readonly back: ReactNode
  // Glow around the turned card: the color of the result
  readonly glow?: string | undefined
  // Direction the card leaves to once judged: left (wrong), down (almost), right (right)
  readonly leaving?: 'left' | 'down' | 'right' | null
}

// A flashcard in full size that turns over, like FlipCard.kt
export function BigFlashcard({ flipped, front, back, glow, leaving = null }: BigFlashcardProps) {
  const classes = [styles.card, leaving ? styles[leaving] : ''].filter(Boolean).join(' ')
  return (
    <div className={classes}>
      <div className={flipped ? `${styles.inner} ${styles.flipped}` : styles.inner}>
        <div className={styles.face} aria-hidden={flipped}>
          {front}
        </div>
        <div
          className={`${styles.face} ${styles.back}`}
          aria-hidden={!flipped}
          style={glow ? { boxShadow: `0 0 0 3px ${glow}, 0 0 18px ${glow}` } : undefined}
        >
          {back}
        </div>
      </div>
    </div>
  )
}
