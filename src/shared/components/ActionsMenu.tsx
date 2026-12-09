import { useEffect, useRef, useState } from 'react'
import styles from './ActionsMenu.module.css'

export interface MenuAction {
  readonly label: string
  readonly onSelect: () => void
  // Set for a choice among several (a sort order): shown as checked or not
  readonly selected?: boolean
}

const ICONS = {
  more: 'M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
  sort: 'M3 18h6v-2H3v2zM3 6v2h18V6H3zm0 7h12v-2H3v2z',
}

interface ActionsMenuProps {
  readonly actions: readonly MenuAction[]
  // Read by screen readers: "Plus d'actions pour L1"
  readonly label: string
  readonly icon?: keyof typeof ICONS
}

// Three dots opening a short list of actions, like ItemActionsMenu on Android
export function ActionsMenu({ actions, label, icon = 'more' }: ActionsMenuProps) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return undefined
    const close = (event: MouseEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [open])

  return (
    <div
      ref={root}
      className={styles.root}
      onKeyDown={(event) => {
        if (event.key === 'Escape') setOpen(false)
      }}
    >
      <button
        type="button"
        className={styles.trigger}
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path fill="currentColor" d={ICONS[icon]} />
        </svg>
      </button>
      {open && (
        <ul className={styles.menu} role="menu">
          {actions.map((action) => (
            <li key={action.label} role="none">
              <button
                type="button"
                role={action.selected === undefined ? 'menuitem' : 'menuitemradio'}
                aria-checked={action.selected}
                className={styles.item}
                onClick={() => {
                  setOpen(false)
                  action.onSelect()
                }}
              >
                {action.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
