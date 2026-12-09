import { useId, type TextareaHTMLAttributes } from 'react'
import styles from './TextField.module.css'

interface TextAreaProps extends Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange'> {
  readonly label: string
  readonly onChange: (value: string) => void
}

// Text on several lines, same look as TextField
export function TextArea({ label, onChange, rows = 5, ...props }: TextAreaProps) {
  const id = useId()
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <textarea
        id={id}
        rows={rows}
        className={`${styles.input} ${styles.multiline}`}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
    </div>
  )
}
