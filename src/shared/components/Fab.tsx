import styles from './Fab.module.css'

interface FabProps {
  readonly label: string
  readonly onClick: () => void
}

// Extended floating button with a "+" and its label, bottom right
export function Fab({ label, onClick }: FabProps) {
  return (
    <button type="button" className={styles.fab} onClick={onClick}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path fill="currentColor" d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" />
      </svg>
      {label}
    </button>
  )
}
