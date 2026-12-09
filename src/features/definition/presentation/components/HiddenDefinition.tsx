import styles from './HiddenDefinition.module.css'

interface HiddenDefinitionProps {
  readonly content: string
  readonly revealed: boolean
  readonly onToggle: () => void
}

// The definition is blurred so the user can try to remember it first; a
// click shows it, another click hides it again. Same as HiddenDefinition.kt.
export function HiddenDefinition({ content, revealed, onToggle }: HiddenDefinitionProps) {
  const hint = revealed ? 'Cliquer pour la masquer' : 'Cliquer pour afficher la définition'
  return (
    <div className={styles.root}>
      <button type="button" className={styles.box} onClick={onToggle} aria-expanded={revealed}>
        {revealed ? (
          <span className={styles.text}>{content}</span>
        ) : (
          // Not read by screen readers either while hidden
          <span className={`${styles.text} ${styles.blurred}`} aria-hidden="true">
            {content}
          </span>
        )}
        {!revealed && <span className={styles.srOnly}>{hint}</span>}
      </button>
      <span className={styles.hint} aria-hidden="true">
        {hint}
      </span>
    </div>
  )
}
