import type { ButtonHTMLAttributes } from 'react'
import styles from './Button.module.css'

type Variant = 'filled' | 'outlined' | 'text'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: Variant
  readonly fullWidth?: boolean
}

// Same three kinds of buttons as Material 3 on Android
export function Button({
  variant = 'filled',
  fullWidth = false,
  className,
  type = 'button',
  ...props
}: ButtonProps) {
  const classes = [styles.button, styles[variant], fullWidth ? styles.fullWidth : '', className]
  return <button type={type} className={classes.filter(Boolean).join(' ')} {...props} />
}
