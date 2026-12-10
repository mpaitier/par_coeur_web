import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAppContainer } from '../../core/di/AppContainer'
import type { FabPosition } from '../../features/settings/domain/entities/FabPosition'
import styles from './FabStack.module.css'

// Under this distance the pointer has only clicked a button, not moved them
const DRAG_THRESHOLD = 6
// Space kept between the buttons and the edges of the window
const MARGIN = 16
// Height of the top bar: the buttons never go over it
const TOP_BAR = 64
// Room for two stacked buttons, to keep them on screen in a smaller window
const STACK_ROOM = 128

interface Drag {
  readonly pointerX: number
  readonly pointerY: number
  // Top left corner of the stack when the pointer went down
  readonly left: number
  readonly top: number
  moved: boolean
}

// The floating buttons of a screen, stacked in its bottom right corner. They
// can be dragged anywhere with the mouse or a finger; once let go they stick
// to the closest side edge of the window. The place is kept for every screen
// and the next visits (SettingsRepository).
export function FabStack({ children }: { readonly children: ReactNode }) {
  const { settingsRepository } = useAppContainer()
  const [position, setPosition] = useState<FabPosition>(() => settingsRepository.getFabPosition())
  // Top left corner while dragging, null otherwise
  const [dragged, setDragged] = useState<{ left: number; top: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  // The click that ends a drag must not press the button under the pointer
  const swallowClick = useRef(false)

  useEffect(() => {
    const onMove = (event: PointerEvent) => {
      const current = drag.current
      if (!current) return
      const dx = event.clientX - current.pointerX
      const dy = event.clientY - current.pointerY
      if (!current.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return
      current.moved = true
      setDragged({ left: current.left + dx, top: current.top + dy })
    }
    const onUp = () => {
      const current = drag.current
      drag.current = null
      const rect = root.current?.getBoundingClientRect()
      if (!current?.moved || !rect) return
      swallowClick.current = true
      // No click follows when the pointer was let go outside the buttons
      window.setTimeout(() => {
        swallowClick.current = false
      }, 0)
      const side = rect.left + rect.width / 2 < window.innerWidth / 2 ? 'LEFT' : 'RIGHT'
      const highest = window.innerHeight - TOP_BAR - MARGIN - rect.height
      const bottom = Math.round(
        Math.min(Math.max(window.innerHeight - rect.bottom, MARGIN), Math.max(highest, MARGIN)),
      )
      const next: FabPosition = { side, bottom }
      setDragged(null)
      setPosition(next)
      settingsRepository.setFabPosition(next)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [settingsRepository])

  const placed = dragged
    ? { left: dragged.left, top: dragged.top }
    : {
        [position.side === 'LEFT' ? 'left' : 'right']: 24,
        // Never under the top bar when the window got smaller since
        bottom: Math.max(
          Math.min(position.bottom, window.innerHeight - TOP_BAR - MARGIN - STACK_ROOM),
          MARGIN,
        ),
      }

  return (
    <div
      ref={root}
      className={[
        styles.stack,
        position.side === 'LEFT' && !dragged ? styles.left : '',
        dragged ? styles.dragging : '',
      ]
        .filter(Boolean)
        .join(' ')}
      style={placed}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        const rect = event.currentTarget.getBoundingClientRect()
        drag.current = {
          pointerX: event.clientX,
          pointerY: event.clientY,
          left: rect.left,
          top: rect.top,
          moved: false,
        }
      }}
      onClickCapture={(event) => {
        if (!swallowClick.current) return
        swallowClick.current = false
        event.stopPropagation()
        event.preventDefault()
      }}
    >
      {children}
    </div>
  )
}
