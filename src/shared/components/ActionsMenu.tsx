import { useEffect, useRef, useState } from 'react'
import styles from './ActionsMenu.module.css'
import { Icon } from './Icon'
import type { IconName } from './icons'

export interface MenuAction {
  readonly label: string
  readonly onSelect: () => void
  // Set for a choice among several (a sort order): shown as checked or not
  readonly selected?: boolean
  // Shown before the label
  readonly icon?: IconName
  // Shown after the label (the direction of a sort), read by screen readers
  // as trailingLabel
  readonly trailingIcon?: IconName
  readonly trailingLabel?: string
  // The menu stays open after this action (flipping a sort shows its new arrow)
  readonly keepOpen?: boolean
}

interface ActionsMenuProps {
  readonly actions: readonly MenuAction[]
  // Read by screen readers: "Plus d'actions pour L1"
  readonly label: string
  readonly icon?: 'more' | 'sort'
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
        <Icon name={icon} />
      </button>
      {open && (
        <ul className={styles.menu} role="menu">
          {actions.map((action) => (
            <li key={action.label} role="none">
              <button
                type="button"
                role={action.selected === undefined ? 'menuitem' : 'menuitemradio'}
                aria-checked={action.selected}
                aria-label={
                  action.trailingLabel ? `${action.label}, ${action.trailingLabel}` : undefined
                }
                className={styles.item}
                onClick={() => {
                  if (!action.keepOpen) setOpen(false)
                  action.onSelect()
                }}
              >
                {action.icon && <Icon name={action.icon} size={20} />}
                {action.label}
                {action.trailingIcon && (
                  <span className={styles.trailing}>
                    <Icon name={action.trailingIcon} size={20} />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
