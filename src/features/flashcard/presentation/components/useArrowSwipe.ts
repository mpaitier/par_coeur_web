import { useEffect } from 'react'
import type { SwipeDirection } from './BigFlashcard'

const DIRECTION_OF: Partial<Record<string, SwipeDirection>> = {
  ArrowLeft: 'left',
  ArrowDown: 'down',
  ArrowRight: 'right',
}

// Swipes the turned card with the arrow keys, wherever the focus is. An arrow
// keeps its usual effect (scrolling) when the card cannot go that way, in a
// text field, and while a window or the image viewer is open. Off without
// onSwipe.
export function useArrowSwipe(
  directions: readonly SwipeDirection[],
  onSwipe: ((direction: SwipeDirection) => void) | undefined,
) {
  useEffect(() => {
    if (onSwipe === undefined) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      const direction = DIRECTION_OF[event.key]
      if (direction === undefined || !directions.includes(direction)) return
      if (event.defaultPrevented || event.repeat) return
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
      if (event.target instanceof Element && event.target.closest('input, textarea, select')) return
      if (document.querySelector('[aria-modal="true"]') !== null) return
      event.preventDefault()
      onSwipe(direction)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [directions, onSwipe])
}
