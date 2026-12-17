import type { ReactNode } from 'react'
import { Link } from 'react-router'
import styles from './TopBar.module.css'
import { useTopBarMenu } from './topBarMenu'

interface TopBarProps {
  readonly title: ReactNode
  // Where the back arrow goes; no arrow without it
  readonly backTo?: string
  // Instead of backTo, what the back arrow does on a screen with steps, like
  // the import of a list
  readonly onBack?: () => void
  readonly actions?: ReactNode
  // A colored line under the bar, like the course themes on Android
  readonly accentColor?: string
}

// The navigation menu comes first on every signed-in screen, then the back
// arrow on the screens that have one
export function TopBar({ title, backTo, onBack, actions, accentColor }: TopBarProps) {
  const menu = useTopBarMenu()
  return (
    <header
      className={styles.bar}
      style={accentColor ? { borderBottomColor: accentColor } : undefined}
    >
      {menu}
      {onBack ? (
        <button type="button" className={styles.back} aria-label="Retour" onClick={onBack}>
          <BackArrow />
        </button>
      ) : (
        backTo && (
          <Link to={backTo} className={styles.back} aria-label="Retour">
            <BackArrow />
          </Link>
        )
      )}
      <h1 className={styles.title}>{title}</h1>
      {actions && <div className={styles.actions}>{actions}</div>}
    </header>
  )
}

function BackArrow() {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <path fill="currentColor" d="M20 11H7.83l5.59-5.59L12 4l-8 8 8 8 1.41-1.41L7.83 13H20v-2z" />
    </svg>
  )
}
