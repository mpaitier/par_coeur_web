import { useRef, useState, type PointerEvent } from 'react'

// Distance before a press becomes a drag
const DRAG_SLOP = 8
// A drag across the whole card turns it this far, in degrees, at most MAX_PEEK;
// released past FLIP_PEEK, the card flips
const FULL_TURN = 120
const MAX_PEEK = 70
const FLIP_PEEK = 30

interface Drag {
  readonly pointerId: number
  readonly startX: number
  readonly startY: number
  readonly width: number
  dragging: boolean
}

const peekOf = (drag: Drag, clientX: number): number =>
  Math.max(-MAX_PEEK, Math.min(MAX_PEEK, (-(clientX - drag.startX) / drag.width) * FULL_TURN))

// Turns a card with the mouse or a finger dragged sideways, like the Android
// card page: peek is the extra turn in degrees (towards the left turns it the
// way it flips), and the card flips when released far enough. A vertical
// drag is left to the page, which scrolls. The click that ends a drag is not a
// click: ask acceptClick before acting on one.
export function useSwipeToFlip(onFlip: () => void) {
  const [peek, setPeek] = useState(0)
  const drag = useRef<Drag | null>(null)
  const justDragged = useRef(false)

  const end = (event: PointerEvent<HTMLElement>, flip: boolean) => {
    const current = drag.current
    if (current === null || current.pointerId !== event.pointerId) return
    drag.current = null
    if (!current.dragging) return
    justDragged.current = true
    if (flip && Math.abs(peekOf(current, event.clientX)) >= FLIP_PEEK) onFlip()
    setPeek(0)
  }

  return {
    peek,
    dragging: peek !== 0,
    handlers: {
      onPointerDown: (event: PointerEvent<HTMLElement>) => {
        if (event.button !== 0) return
        justDragged.current = false
        drag.current = {
          pointerId: event.pointerId,
          startX: event.clientX,
          startY: event.clientY,
          width: Math.max(event.currentTarget.getBoundingClientRect().width, 1),
          dragging: false,
        }
      },
      onPointerMove: (event: PointerEvent<HTMLElement>) => {
        const current = drag.current
        if (current === null || current.pointerId !== event.pointerId) return
        if (!current.dragging) {
          const x = event.clientX - current.startX
          const y = event.clientY - current.startY
          if (Math.hypot(x, y) <= DRAG_SLOP) return
          if (Math.abs(y) > Math.abs(x)) {
            drag.current = null
            return
          }
          current.dragging = true
          const element = event.currentTarget
          if (typeof element.setPointerCapture === 'function') {
            element.setPointerCapture(event.pointerId)
          }
        }
        setPeek(peekOf(current, event.clientX))
      },
      onPointerUp: (event: PointerEvent<HTMLElement>) => end(event, true),
      onPointerCancel: (event: PointerEvent<HTMLElement>) => end(event, false),
    },
    acceptClick: (): boolean => {
      if (!justDragged.current) return true
      justDragged.current = false
      return false
    },
  }
}
