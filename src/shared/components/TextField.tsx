import { useId, type InputHTMLAttributes } from 'react'
import styles from './TextField.module.css'

interface TextFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  readonly label: string
  readonly onChange: (value: string) => void
  // Small text under the field: a rule, or an error when isError is set
  readonly supportingText?: string | undefined
  readonly isError?: boolean
}

export function TextField({
  label,
  onChange,
  supportingText,
  isError = false,
  ...props
}: TextFieldProps) {
  const id = useId()
  const supportId = `${id}-support`
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <input
        id={id}
        className={styles.input}
        aria-invalid={isError}
        aria-describedby={supportingText ? supportId : undefined}
        onChange={(event) => onChange(event.target.value)}
        {...props}
      />
      {supportingText && (
        <span id={supportId} className={isError ? styles.error : styles.support}>
          {supportingText}
        </span>
      )}
    </div>
  )
}
