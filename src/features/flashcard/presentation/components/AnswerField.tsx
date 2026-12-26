import { useRef } from 'react'
import { useAutoGrow } from '../../../../shared/components/useAutoGrow'
import styles from './AnswerField.module.css'

// Lines shown before anything is written
const MIN_ROWS = 6

interface AnswerFieldProps {
  readonly value: string
  readonly disabled: boolean
  readonly onChange: (value: string) => void
}

// Where the answer of a training card is written: as tall as the text, so it
// never scrolls
export function AnswerField({ value, disabled, onChange }: AnswerFieldProps) {
  const field = useRef<HTMLTextAreaElement>(null)
  useAutoGrow(field, value, MIN_ROWS, true)
  return (
    <textarea
      ref={field}
      rows={MIN_ROWS}
      className={styles.field}
      aria-label="Ma réponse"
      placeholder="Écrire ici"
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}
