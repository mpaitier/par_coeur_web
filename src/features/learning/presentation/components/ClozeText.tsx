import type { ExerciseKind, ExercisePart } from '../../domain/entities/Exercise'
import styles from './ClozeText.module.css'

interface ClozeTextProps {
  readonly parts: readonly ExercisePart[]
  readonly kind: ExerciseKind
  readonly answers: ReadonlyMap<number, string>
  readonly placedWords: ReadonlyMap<number, string>
  readonly selectedBlank: number | null
  // null until checked; then each blank turns green or red, and a wrong blank
  // shows the answer given, struck through, next to the expected word
  readonly correctBlanks: ReadonlySet<number> | null
  readonly givenAnswers: ReadonlyMap<number, string>
  readonly onBlankClick: (index: number) => void
  readonly onAnswerChange: (index: number, text: string) => void
}

// The definition text with its blanks, wrapped like a paragraph, like
// ClozeText.kt. A typed blank grows with what is typed.
export function ClozeText({
  parts,
  kind,
  answers,
  placedWords,
  selectedBlank,
  correctBlanks,
  givenAnswers,
  onBlankClick,
  onAnswerChange,
}: ClozeTextProps) {
  return (
    <p className={styles.text}>
      {parts.map((part, position) => {
        if (part.type === 'TEXT') return <span key={position}>{part.text}</span>
        const result = correctBlanks === null ? null : correctBlanks.has(part.index)
        const label = `Trou ${part.index + 1}`
        if (result === false) {
          const given = givenAnswers.get(part.index) ?? ''
          return (
            <span
              key={position}
              className={styles.wrongAnswer}
              aria-label={`${label} : faux, ${given} au lieu de ${part.answer}`}
            >
              <del>{given}</del>
              {' → '}
              {part.answer}
            </span>
          )
        }
        if (result === true && kind === 'PLACE_WORDS') {
          return (
            <span
              key={position}
              className={styles.right}
              aria-label={`${label} : juste, ${part.answer}`}
            >
              {part.answer}
            </span>
          )
        }
        if (kind === 'PLACE_WORDS') {
          const word = placedWords.get(part.index)
          return (
            <button
              key={position}
              type="button"
              className={
                selectedBlank === part.index ? `${styles.slot} ${styles.selected}` : styles.slot
              }
              aria-label={word ? `${label} : ${word}` : label}
              aria-pressed={selectedBlank === part.index}
              onClick={() => onBlankClick(part.index)}
            >
              {word ?? ''}
            </button>
          )
        }
        const prefix = kind === 'FIRST_LETTER' ? part.answer.slice(0, 1) : ''
        const value = answers.get(part.index) ?? ''
        return (
          <span
            key={position}
            className={result ? `${styles.typed} ${styles.typedRight}` : styles.typed}
          >
            {prefix}
            <input
              aria-label={label}
              value={value}
              disabled={correctBlanks !== null}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              style={{ width: `${Math.max(3, value.length + 1)}ch` }}
              onChange={(event) => onAnswerChange(part.index, event.target.value)}
            />
          </span>
        )
      })}
    </p>
  )
}
