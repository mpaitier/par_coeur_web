import { useState, type PointerEvent, type ReactNode } from 'react'
import styles from './BigFlashcard.module.css'

export type SwipeDirection = 'left' | 'down' | 'right'

interface BigFlashcardProps {
  readonly flipped: boolean
  readonly front: ReactNode
  readonly back: ReactNode
  // Glow around the turned card: the color of the result
  readonly glow?: string | undefined
  // Line around the card before it is turned: the color of its last result
  readonly edge?: string | undefined
  // Direction the card leaves to once judged: left (wrong), down (almost), right (right)
  readonly leaving?: SwipeDirection | null
  // Directions the card can be swiped to, with the glow each one shows while
  // dragging. No swipe without onSwipe.
  readonly swipeColors?: Partial<Record<SwipeDirection, string>> | undefined
  readonly onSwipe?: ((direction: SwipeDirection) => void) | undefined
  // A click on the card, not one that ends a swipe nor one on a link or a
  // button inside. Only on a card that can be swiped.
  readonly onPress?: (() => void) | undefined
  // Button over the top right corner, the same on both faces: it follows the card
  readonly corner?: ReactNode
  // Extra turn in degrees while the card is dragged to flip it (see
  // useSwipeToFlip); it follows the pointer without delay
  readonly peek?: number
  // The card starts to turn and lies back, again and again, to show it can be
  // turned
  readonly hinting?: boolean
}

// Distance before a press becomes a drag, then past which a released card is judged:
// a share of the card width on the sides (at least SIDE_MIN), DOWN_THRESHOLD downwards
const DRAG_SLOP = 8
const SIDE_SHARE = 0.3
const SIDE_MIN = 80
const DOWN_THRESHOLD = 120
// Tilt of a card dragged sideways by its own width
const MAX_ROTATION = 12
// What keeps its own click inside the card
const CLICKABLE = 'a, button, input, label'

interface Drag {
  readonly pointerId: number
  // Width of the card when pressed
  readonly width: number
  readonly startX: number
  readonly startY: number
  readonly x: number
  readonly y: number
  readonly dragging: boolean
}

// Direction of a card released at this offset: the side it went the furthest
// to, if past its threshold. Swiping up gives nothing.
function directionOf(x: number, y: number, width: number): SwipeDirection | null {
  const side = Math.max(width * SIDE_SHARE, SIDE_MIN)
  if (Math.abs(x) >= y && x > side) return 'right'
  if (Math.abs(x) >= y && x < -side) return 'left'
  if (y > Math.abs(x) && y > DOWN_THRESHOLD) return 'down'
  return null
}

// A flashcard in full size that turns over, like FlipCard.kt. Once turned,
// it can be dragged with the mouse or a finger, like the Android training card.
export function BigFlashcard({
  flipped,
  front,
  back,
  glow,
  edge,
  leaving = null,
  swipeColors,
  onSwipe,
  onPress,
  corner,
  peek = 0,
  hinting = false,
}: BigFlashcardProps) {
  const [drag, setDrag] = useState<Drag | null>(null)
  const canSwipe = onSwipe !== undefined && swipeColors !== undefined && leaving === null
  const target = drag?.dragging ? directionOf(drag.x, drag.y, drag.width) : null
  const shownGlow = (target !== null ? swipeColors?.[target] : undefined) ?? glow

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!canSwipe || event.button !== 0) return
    setDrag({
      pointerId: event.pointerId,
      width: event.currentTarget.getBoundingClientRect().width,
      startX: event.clientX,
      startY: event.clientY,
      x: 0,
      y: 0,
      dragging: false,
    })
  }
  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!canSwipe || drag === null || drag.pointerId !== event.pointerId) return
    const x = event.clientX - drag.startX
    const y = event.clientY - drag.startY
    if (!drag.dragging) {
      if (Math.hypot(x, y) <= DRAG_SLOP) return
      // A move starting upwards is not a swipe
      if (Math.abs(x) < Math.abs(y) && y < 0) {
        setDrag(null)
        return
      }
      const element = event.currentTarget
      if (typeof element.setPointerCapture === 'function')
        element.setPointerCapture(event.pointerId)
    }
    setDrag({ ...drag, x, y, dragging: true })
  }
  const onPointerEnd = (event: PointerEvent<HTMLDivElement>) => {
    if (drag === null || drag.pointerId !== event.pointerId) return
    const direction = drag.dragging ? directionOf(drag.x, drag.y, drag.width) : null
    if (direction !== null && swipeColors?.[direction] !== undefined && canSwipe) {
      // The card leaves from where it was released
      onSwipe(direction)
      return
    }
    setDrag(null)
    if (drag.dragging || !canSwipe) return
    if (event.target instanceof Element && event.target.closest(CLICKABLE) !== null) return
    onPress?.()
  }

  const classes = [
    styles.card,
    canSwipe ? styles.swipeable : '',
    drag?.dragging && leaving === null ? styles.dragging : '',
    leaving ? styles[leaving] : '',
  ]
    .filter(Boolean)
    .join(' ')
  // On both faces: the turned card can show its question again
  const glowStyle = shownGlow
    ? { boxShadow: `0 0 0 3px ${shownGlow}, 0 0 18px ${shownGlow}` }
    : edge
      ? { boxShadow: `0 0 0 3px ${edge}` }
      : undefined
  const transform =
    drag?.dragging && leaving === null
      ? `translate(${drag.x}px, ${drag.y}px) rotate(${(drag.x / Math.max(drag.width, 1)) * MAX_ROTATION}deg)`
      : undefined
  return (
    <div
      role="group"
      aria-label="Carte"
      className={classes}
      style={transform ? { transform } : undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={() => setDrag(null)}
    >
      <div
        className={[
          styles.inner,
          flipped ? styles.flipped : '',
          peek !== 0 ? styles.peeking : '',
          hinting && !flipped && peek === 0 ? styles.hinting : '',
        ]
          .filter(Boolean)
          .join(' ')}
        style={peek !== 0 ? { transform: `rotateY(${(flipped ? 180 : 0) + peek}deg)` } : undefined}
      >
        <div className={styles.face} aria-hidden={flipped} style={glowStyle}>
          {front}
        </div>
        <div className={`${styles.face} ${styles.back}`} aria-hidden={!flipped} style={glowStyle}>
          {back}
        </div>
      </div>
      {corner && <div className={styles.corner}>{corner}</div>}
    </div>
  )
}
