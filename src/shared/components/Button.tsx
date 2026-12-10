import type { ButtonHTMLAttributes } from 'react'
import { Link, type LinkProps } from 'react-router'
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

interface ButtonLinkProps extends LinkProps {
  readonly variant?: Variant
}

// A link that looks like a button, for a button that opens another screen
export function ButtonLink({ variant = 'text', className, ...props }: ButtonLinkProps) {
  const classes = [styles.button, styles.link, styles[variant], className]
  return <Link className={classes.filter(Boolean).join(' ')} {...props} />
}
