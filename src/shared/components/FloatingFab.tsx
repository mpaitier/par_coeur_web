import { useEffect, useRef, useState } from 'react'
import { useAppContainer } from '../../core/di/AppContainer'
import type { FabId, FabPosition } from '../../features/settings/domain/entities/FabPosition'
import { Fab } from './Fab'
import styles from './FloatingFab.module.css'
import type { IconName } from './icons'

// Under this distance the pointer has only clicked the button, not moved it
const DRAG_THRESHOLD = 6
// Space kept between the button and the edges of the window
const MARGIN = 16
// Height of the top bar: the button never goes over it
const TOP_BAR = 64
// Height of a floating button, to keep it on screen in a smaller window
const BUTTON_HEIGHT = 56

interface Drag {
  readonly pointerX: number
  readonly pointerY: number
  // Top left corner of the button when the pointer went down
  readonly left: number
  readonly top: number
  moved: boolean
}

interface FloatingFabProps {
  // Which button: each one keeps its own place
  readonly id: FabId
  readonly label: string
  readonly onClick: () => void
  readonly icon?: IconName
  readonly variant?: 'primary' | 'secondary'
}

// A floating button that can be dragged anywhere with the mouse or a finger.
// Once let go it sticks to the closest side edge of the window. Its place is
// kept for every screen and the next visits (SettingsRepository), apart from
// the other floating buttons.
export function FloatingFab({
  id,
  label,
  onClick,
  icon = 'add',
  variant = 'primary',
}: FloatingFabProps) {
  const { settingsRepository } = useAppContainer()
  const [position, setPosition] = useState<FabPosition>(() => settingsRepository.getFabPosition(id))
  // Top left corner while dragging, null otherwise
  const [dragged, setDragged] = useState<{ left: number; top: number } | null>(null)
  const root = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  // The click that ends a drag must not press the button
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
      // No click follows when the pointer was let go outside the button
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
      settingsRepository.setFabPosition(id, next)
    }
    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onUp)
    window.addEventListener('pointercancel', onUp)
    return () => {
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onUp)
      window.removeEventListener('pointercancel', onUp)
    }
  }, [settingsRepository, id])

  const placed = dragged
    ? { left: dragged.left, top: dragged.top }
    : {
        [position.side === 'LEFT' ? 'left' : 'right']: 24,
        // Never under the top bar when the window got smaller since
        bottom: Math.max(
          Math.min(position.bottom, window.innerHeight - TOP_BAR - MARGIN - BUTTON_HEIGHT),
          MARGIN,
        ),
      }

  return (
    <div
      ref={root}
      className={dragged ? `${styles.floating} ${styles.dragging}` : styles.floating}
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
      <Fab label={label} onClick={onClick} icon={icon} variant={variant} />
    </div>
  )
}
