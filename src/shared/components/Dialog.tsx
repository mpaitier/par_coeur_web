import { useEffect, useId, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import styles from './Dialog.module.css'

interface DialogProps {
  readonly title: string
  readonly onDismiss: () => void
  readonly children: ReactNode
  // Buttons at the bottom, right aligned
  readonly actions: ReactNode
  // A small button next to the title, never focused when the dialog opens
  readonly titleAction?: ReactNode
  // The window can be made wider or taller by dragging its corner (long texts to write)
  readonly resizable?: boolean
  // Width of a resizable window when it opens, in pixels, within the screen
  readonly initialWidth?: number
}

// The focus goes to the first field or button, except those marked
// data-no-autofocus (the button next to the title)
const FIRST_FOCUS = ':is(input, select, textarea, button:not([disabled])):not([data-no-autofocus])'

// Modal window, like AlertDialog on Android: Escape or a click outside
// closes it, the focus goes to its first field or button
export function Dialog({
  title,
  onDismiss,
  children,
  actions,
  titleAction,
  resizable = false,
  initialWidth = 440,
}: DialogProps) {
  const titleId = useId()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const previous = document.activeElement
    panel.current?.querySelector<HTMLElement>(FIRST_FOCUS)?.focus()
    return () => {
      if (previous instanceof HTMLElement) previous.focus()
    }
  }, [])

  return createPortal(
    <div
      className={resizable ? `${styles.backdrop} ${styles.wideBackdrop}` : styles.backdrop}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onDismiss()
      }}
    >
      <div
        ref={panel}
        className={resizable ? `${styles.panel} ${styles.resizable}` : styles.panel}
        // Only when it opens: the browser then writes the size chosen by hand
        style={resizable ? { width: `${initialWidth}px` } : undefined}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            event.stopPropagation()
            onDismiss()
          }
        }}
      >
        {titleAction === undefined ? (
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
        ) : (
          <div className={styles.header}>
            <h2 id={titleId} className={styles.title}>
              {title}
            </h2>
            {titleAction}
          </div>
        )}
        <div className={styles.content}>{children}</div>
        <div className={styles.actions}>{actions}</div>
      </div>
    </div>,
    document.body,
  )
}
