import { useEffect, useRef, useState, type CSSProperties } from 'react'
import styles from './HoldButton.module.css'

export const HOLD_MILLIS = 2_000

interface HoldButtonProps {
  readonly label: string
  readonly onHeld: () => void
}

type Press = 'pointer' | 'key'

const isPressKey = (key: string) => key === ' ' || key === 'Enter'

// Button of a destructive action, which only runs once it was held for two
// seconds, with the mouse, a finger, Space or Enter. It fills up meanwhile, and
// empties if released early. Same as HoldButton.kt.
export function HoldButton({ label, onHeld }: HoldButtonProps) {
  const [press, setPress] = useState<Press | null>(null)
  const held = useRef(false)
  const wasPressed = useRef(false)
  const latestOnHeld = useRef(onHeld)
  useEffect(() => {
    latestOnHeld.current = onHeld
  })

  useEffect(() => {
    if (press === null) return undefined
    const timer = setTimeout(() => {
      // A key still down would press the button focused next: wait for its release
      if (press === 'key') held.current = true
      else latestOnHeld.current()
    }, HOLD_MILLIS)
    return () => clearTimeout(timer)
  }, [press])

  const start = (kind: Press) => {
    held.current = false
    wasPressed.current = true
    setPress(kind)
  }
  const stop = () => {
    held.current = false
    setPress(null)
  }

  return (
    <button
      type="button"
      className={press === null ? styles.button : `${styles.button} ${styles.pressed}`}
      style={{ '--hold': `${HOLD_MILLIS}ms` } as CSSProperties}
      onPointerDown={(event) => {
        if (event.button === 0) start('pointer')
      }}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (!isPressKey(event.key)) return
        event.preventDefault()
        if (!event.repeat) start('key')
      }}
      onKeyUp={(event) => {
        if (!isPressKey(event.key)) return
        event.preventDefault()
        const done = held.current
        stop()
        if (done) onHeld()
      }}
      onBlur={stop}
      // A screen reader clicks without pressing: its action is already deliberate.
      // The click that ends a press is ignored.
      onClick={() => {
        if (!wasPressed.current) onHeld()
        wasPressed.current = false
      }}
    >
      <span className={styles.label}>{label}</span>
    </button>
  )
}
