import { useState } from 'react'
import { Link } from 'react-router'
import { flashcardPath } from '../../../../navigation/routes'
import { IconButton } from '../../../../shared/components/IconButton'
import { MarkdownText } from '../../../../shared/components/markdown/MarkdownText'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import { lastReviewedAt, recentResults, type Flashcard } from '../../domain/entities/Flashcard'
import { plainQuestion } from '../../domain/usecases/FlashcardUseCases'
import styles from './FlashcardGridCard.module.css'
import { FlashcardHistory } from './FlashcardHistory'
import { shortReviewLabel } from './resultLabels'

// A flashcard in the grid of its chapter: always the same size, a long text
// is cut. The flip button turns the whole card: the front has the question
// and the history, the back the answer only. A click on the text opens the
// flashcard.
export function FlashcardGridCard({ flashcard }: { readonly flashcard: Flashcard }) {
  const [flipped, setFlipped] = useState(false)
  const flip = (label: string) => (
    <IconButton
      icon="flip"
      label={label}
      className={styles.flip}
      onClick={() => setFlipped((value) => !value)}
    />
  )
  return (
    <article className={styles.card} aria-label={plainQuestion(flashcard)}>
      <div className={flipped ? `${styles.inner} ${styles.flipped}` : styles.inner}>
        <div className={styles.face} aria-hidden={flipped} inert={flipped}>
          {/* Inside the link: the links of the question only show their text */}
          <Link to={flashcardPath(flashcard.id)} className={styles.text}>
            <MarkdownText markdown={flashcard.question} links={false} />
          </Link>
          {flip('Retourner la carte')}
          <div className={styles.footer}>
            <FlashcardHistory results={recentResults(flashcard)} stretch />
            <div className={styles.meta}>
              <span>{shortReviewLabel(lastReviewedAt(flashcard))}</span>
              <VisibilityLabel isShared={flashcard.isShared} isPublic={flashcard.isPublic} />
            </div>
          </div>
        </div>
        <div className={`${styles.face} ${styles.back}`} aria-hidden={!flipped} inert={!flipped}>
          {/* Inside the link: the links of the answer only show their text */}
          <Link to={flashcardPath(flashcard.id)} className={`${styles.text} ${styles.answer}`}>
            <MarkdownText markdown={flashcard.answer} links={false} />
          </Link>
          {flip('Revenir à la question')}
        </div>
      </div>
    </article>
  )
}
