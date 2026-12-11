import { errorCount, isExact, type BlankPageResult } from '../../domain/entities/Exercise'
import { MarkdownText } from '../../../../shared/components/markdown/MarkdownText'
import styles from './ExercisePanels.module.css'

// Level 4 corrected: forgotten characters underlined in red, extra ones
// struck through in red, then the expected definition when it differs, with
// its Markdown. The differences are counted on the plain text.
export function BlankPageCorrection({
  result,
  content,
}: {
  readonly result: BlankPageResult
  readonly content: string
}) {
  const exact = isExact(result)
  return (
    <>
      <section className={styles.panel} aria-label="Correction">
        <h2 className={exact ? styles.success : styles.error}>
          {exact
            ? 'Recopie parfaite, au caractère près !'
            : `Différences avec la définition : ${errorCount(result)}`}
        </h2>
        <p className={styles.diff}>
          {result.segments.map((segment, index) =>
            segment.kind === 'SAME' ? (
              <span key={index}>{segment.text}</span>
            ) : segment.kind === 'MISSING' ? (
              <ins key={index} className={styles.missing}>
                {segment.text}
              </ins>
            ) : (
              <del key={index} className={styles.extra}>
                {segment.text}
              </del>
            ),
          )}
        </p>
        {!exact && <p className={styles.legend}>Souligné : oublié. Barré : en trop.</p>}
      </section>
      {!exact && (
        <section className={styles.panel} aria-label="Définition attendue">
          <h2 className={styles.label}>Définition attendue</h2>
          <MarkdownText markdown={content} className={styles.expected} />
        </section>
      )}
    </>
  )
}
