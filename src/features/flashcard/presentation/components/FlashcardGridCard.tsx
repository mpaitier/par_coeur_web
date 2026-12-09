import { useState } from 'react'
import { Link } from 'react-router'
import { flashcardPath } from '../../../../navigation/routes'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import { lastReviewedAt, recentResults, type Flashcard } from '../../domain/entities/Flashcard'
import styles from './FlashcardGridCard.module.css'
import { FlashcardHistory } from './FlashcardHistory'
import { shortReviewLabel } from './resultLabels'

// A flashcard in the grid of its chapter: always the same size, a long text
// is cut. The flip button turns it, the answer stays blurred; a click anywhere
// else opens the flashcard. Same as FlashcardGridCard.kt.
export function FlashcardGridCard({ flashcard }: { readonly flashcard: Flashcard }) {
  const [flipped, setFlipped] = useState(false)
  return (
    <article className={styles.card} aria-label={flashcard.question}>
      <div className={flipped ? `${styles.inner} ${styles.flipped}` : styles.inner}>
        <div className={styles.face} aria-hidden={flipped}>
          <Link
            to={flashcardPath(flashcard.id)}
            className={styles.text}
            tabIndex={flipped ? -1 : 0}
          >
            {flashcard.question}
          </Link>
        </div>
        <div className={`${styles.face} ${styles.back}`} aria-hidden={!flipped}>
          <Link
            to={flashcardPath(flashcard.id)}
            className={styles.text}
            tabIndex={flipped ? 0 : -1}
          >
            <span className={styles.blurred} aria-hidden="true">
              {flashcard.answer}
            </span>
            <span className={styles.hint}>Réponse masquée</span>
          </Link>
        </div>
      </div>
      <button
        type="button"
        className={styles.flip}
        aria-label="Retourner la carte"
        aria-pressed={flipped}
        onClick={() => setFlipped((value) => !value)}
      >
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            fill="currentColor"
            d="M12 6V3L8 7l4 4V8c2.76 0 5 2.24 5 5a5 5 0 0 1-8.66 3.4l-1.42 1.42A7 7 0 0 0 19 13c0-3.87-3.13-7-7-7zm-5 7c0-.79.18-1.53.5-2.2L6.04 9.34A6.96 6.96 0 0 0 5 13h2z"
          />
        </svg>
      </button>
      <div className={styles.footer}>
        <FlashcardHistory results={recentResults(flashcard)} />
        <div className={styles.meta}>
          <span>{shortReviewLabel(lastReviewedAt(flashcard))}</span>
          <VisibilityLabel isShared={flashcard.isShared} isPublic={flashcard.isPublic} />
        </div>
      </div>
    </article>
  )
}
