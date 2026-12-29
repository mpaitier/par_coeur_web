import { useEffect } from 'react'

// Where the space bar keeps its own effect: writing a space, or pressing what
// has the focus
const OWN_SPACE = 'input, textarea, select, button, a, summary, [contenteditable="true"]'

// Turns the card with the space bar, wherever the focus is except on a field,
// a button or a link, and not under a window or the image viewer. The page
// does not scroll then. Off without onTurn.
export function useSpaceToTurn(onTurn: (() => void) | undefined) {
  useEffect(() => {
    if (onTurn === undefined) return undefined
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== ' ' || event.defaultPrevented) return
      if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return
      if (event.target instanceof Element && event.target.closest(OWN_SPACE)) return
      if (document.querySelector('[aria-modal="true"]') !== null) return
      event.preventDefault()
      // A key held down turns the card once
      if (!event.repeat) onTurn()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onTurn])
}
