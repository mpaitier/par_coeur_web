import styles from './Fab.module.css'
import { Icon } from './Icon'
import type { IconName } from './icons'

interface FabProps {
  readonly label: string
  readonly onClick: () => void
  readonly icon?: IconName
  // The secondary one sits above the main one, in a softer color
  readonly variant?: 'primary' | 'secondary'
}

// Extended floating button with an icon and its label. Placed in a FabStack,
// which puts the buttons of the screen in a corner and lets them move.
export function Fab({ label, onClick, icon = 'add', variant = 'primary' }: FabProps) {
  return (
    <button type="button" className={`${styles.fab} ${styles[variant]}`} onClick={onClick}>
      <Icon name={icon} />
      {label}
    </button>
  )
}
