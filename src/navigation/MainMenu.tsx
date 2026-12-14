import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { Link, useLocation } from 'react-router'
import { useCurrentUser } from '../features/auth/presentation/viewmodels/session'
import { AndroidDownloadLink } from '../features/download/presentation/components/AndroidDownloadLink'
import { AppLogo } from '../shared/components/AppLogo'
import { Icon } from '../shared/components/Icon'
import { courseOfPath } from './courseTree'
import { CourseTreeMenu } from './CourseTreeMenu'
import styles from './MainMenu.module.css'
import { Routes } from './routes'
import { useCourseTree } from './useCourseTree'

import type { MainDestination } from './mainDestination'

const DESTINATIONS: readonly { id: MainDestination; label: string; to: string; icon: string }[] = [
  {
    id: 'courses',
    label: 'Cours',
    to: Routes.home,
    icon: 'M21 5c-1.11-.35-2.33-.5-3.5-.5-1.95 0-4.05.4-5.5 1.5-1.45-1.1-3.55-1.5-5.5-1.5S2.45 4.9 1 6v14.65c0 .25.25.5.5.5.1 0 .15-.05.25-.05C3.1 20.45 5.05 20 6.5 20c1.95 0 4.05.4 5.5 1.5 1.35-.85 3.8-1.5 5.5-1.5 1.65 0 3.35.3 4.75 1.05.1.05.15.05.25.05.25 0 .5-.25.5-.5V6c-.6-.45-1.25-.75-2-1zm0 13.5c-1.1-.35-2.3-.5-3.5-.5-1.7 0-4.15.65-5.5 1.5V8c1.35-.85 3.8-1.5 5.5-1.5 1.2 0 2.4.15 3.5.5v11.5z',
  },
  {
    id: 'calendar',
    label: 'Calendrier',
    to: Routes.calendar,
    icon: 'M19 4h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20a2 2 0 0 0 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V10h14v10zM9 14H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2zm-8 4H7v-2h2v2zm4 0h-2v-2h2v2zm4 0h-2v-2h2v2z',
  },
  {
    id: 'library',
    label: 'Librairie',
    to: Routes.library,
    icon: 'M12 3 1 9l11 6 9-4.91V17h2V9L12 3zM5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82z',
  },
  {
    id: 'settings',
    label: 'Paramètres',
    to: Routes.settings,
    icon: 'M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z',
  },
]

// The main screens of the site, in a panel opened from the bar of every
// screen, like MainMenuButton on Android.
export function MainMenu({ current }: { readonly current: MainDestination }) {
  const [open, setOpen] = useState(false)
  const titleId = useId()
  const trigger = useRef<HTMLButtonElement>(null)
  const panel = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return undefined
    panel.current?.querySelector<HTMLElement>('a')?.focus()
    const button = trigger.current
    return () => button?.focus()
  }, [open])

  return (
    <>
      <button
        ref={trigger}
        type="button"
        className={styles.trigger}
        aria-label="Ouvrir le menu"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
      >
        <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
          <path fill="currentColor" d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
        </svg>
      </button>
      {open &&
        createPortal(
          <div
            className={styles.backdrop}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) setOpen(false)
            }}
          >
            <nav
              ref={panel}
              className={`${styles.panel} site-colors`}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              onKeyDown={(event) => {
                if (event.key === 'Escape') setOpen(false)
              }}
            >
              <div className={styles.header}>
                <h2 id={titleId} className={styles.title}>
                  <AppLogo />
                  Par cœur
                </h2>
                <button
                  type="button"
                  className={styles.trigger}
                  aria-label="Fermer le menu"
                  onClick={() => setOpen(false)}
                >
                  <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                    <path
                      fill="currentColor"
                      d="M19 6.41 17.59 5 12 10.59 6.41 5 5 6.41 10.59 12 5 17.59 6.41 19 12 13.41 17.59 19 19 17.59 13.41 12z"
                    />
                  </svg>
                </button>
              </div>
              <ul className={styles.list}>
                {DESTINATIONS.map((destination) => {
                  const link = (
                    <Link
                      to={destination.to}
                      className={styles.item}
                      aria-current={destination.id === current ? 'page' : undefined}
                      onClick={() => setOpen(false)}
                    >
                      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
                        <path fill="currentColor" d={destination.icon} />
                      </svg>
                      {destination.label}
                    </Link>
                  )
                  return (
                    <li key={destination.id}>
                      {destination.id === 'courses' ? (
                        <CoursesEntry link={link} onNavigate={() => setOpen(false)} />
                      ) : (
                        link
                      )}
                    </li>
                  )
                })}
              </ul>
              {/* Apart from the screens of the site, at the bottom of the panel */}
              <div className={styles.footer}>
                <AndroidDownloadLink className={styles.item} />
              </div>
            </nav>
          </div>,
          document.body,
        )}
    </>
  )
}

// "Cours" in the menu: the link to the years, and an arrow that opens the
// tree of the years, courses and chapters. Open from the start on a screen
// inside a course, down to that course.
function CoursesEntry({
  link,
  onNavigate,
}: {
  readonly link: ReactNode
  readonly onNavigate: () => void
}) {
  const user = useCurrentUser()
  const tree = useCourseTree(user.id)
  const location = useLocation()
  const currentCourseId = courseOfPath(tree, location.pathname)
  const insideCourse = /^\/(courses|chapters)\/./.test(location.pathname)
  const [expanded, setExpanded] = useState(insideCourse)
  return (
    <>
      <div className={styles.entry}>
        {link}
        <button
          type="button"
          className={styles.expand}
          aria-expanded={expanded}
          aria-label={expanded ? 'Replier les cours' : 'Déplier les cours'}
          onClick={() => setExpanded((value) => !value)}
        >
          <Icon name={expanded ? 'collapse' : 'expand'} />
        </button>
      </div>
      {expanded && (
        <CourseTreeMenu tree={tree} currentCourseId={currentCourseId} onNavigate={onNavigate} />
      )}
    </>
  )
}
