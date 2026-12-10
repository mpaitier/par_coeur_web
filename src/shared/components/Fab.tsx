import styles from './Fab.module.css'
import { Icon } from './Icon'

interface FabProps {
  readonly label: string
  readonly onClick: () => void
}

// Extended floating button with a "+" and its label, bottom right
export function Fab({ label, onClick }: FabProps) {
  return (
    <button type="button" className={styles.fab} onClick={onClick}>
      <Icon name="add" />
      {label}
    </button>
  )
}
