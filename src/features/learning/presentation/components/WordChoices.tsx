import styles from './WordChoices.module.css'

interface WordChoicesProps {
  readonly choices: readonly string[]
  readonly used: ReadonlySet<number>
  readonly onChoice: (index: number) => void
}

// Level 1: the words to place. A placed word stays visible but can no longer be used.
export function WordChoices({ choices, used, onChoice }: WordChoicesProps) {
  return (
    <div className={styles.choices} aria-label="Mots à placer">
      {choices.map((word, index) => (
        <button
          key={`${word}-${index}`}
          type="button"
          className={styles.chip}
          disabled={used.has(index)}
          onClick={() => onChoice(index)}
        >
          {word}
        </button>
      ))}
    </div>
  )
}
