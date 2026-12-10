import type { ButtonHTMLAttributes } from 'react'
import { Icon } from './Icon'
import styles from './IconButton.module.css'
import type { IconName } from './icons'

interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  readonly icon: IconName
  // Read by screen readers and shown when the mouse stays on the button
  readonly label: string
}

// A round button with only an icon, like IconButton on Android
export function IconButton({ icon, label, className, type = 'button', ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      className={[styles.button, className].filter(Boolean).join(' ')}
      aria-label={label}
      title={label}
      {...props}
    >
      <Icon name={icon} />
    </button>
  )
}
