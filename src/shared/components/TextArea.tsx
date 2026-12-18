import { useId, useRef, type TextareaHTMLAttributes } from 'react'
import styles from './TextField.module.css'
import { useAutoGrow } from './useAutoGrow'

interface TextAreaProps extends Omit<
  TextareaHTMLAttributes<HTMLTextAreaElement>,
  'onChange' | 'value'
> {
  readonly label: string
  readonly value: string
  readonly onChange: (value: string) => void
  // As tall as the text plus two empty lines, never under rows
  readonly autoGrow?: boolean
}

// Text on several lines, same look as TextField
export function TextArea({ label, onChange, rows = 5, autoGrow = false, ...props }: TextAreaProps) {
  const id = useId()
  const textArea = useRef<HTMLTextAreaElement>(null)
  useAutoGrow(textArea, props.value, rows, autoGrow)
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <textarea
        ref={textArea}
        id={id}
        rows={rows}
        className={`${styles.input} ${styles.multiline} ${autoGrow ? styles.grows : ''}`}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
    </div>
  )
}
