import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import styles from './ConfettiExplosion.module.css'
import { confettiPieces, placeAt } from './confettiPieces'

const PIECE_COUNT = 160
const DURATION_SECONDS = 4
const FADE_SECONDS = 0.8
// Height of the explosion, as a share of the window
const CENTER_Y = 0.35
// A piece is a rectangle, less high than wide
const HEIGHT_RATIO = 0.6
// Colors of the levels, then blue, purple and pink
const COLORS = ['#F44336', '#FF9800', '#FFC107', '#4CAF50', '#2196F3', '#9C27B0', '#E91E63']

// matchMedia is missing in some test environments
const reducesMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

// One explosion of confetti drawn over the page, which can still be used under
// it. onEnd is called once the pieces are gone, to remove it. Skipped when the
// system asks for less motion. Same as ConfettiExplosion.kt.
export function ConfettiExplosion({ onEnd }: { readonly onEnd: () => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latestOnEnd = useRef(onEnd)
  useEffect(() => {
    latestOnEnd.current = onEnd
  })

  useEffect(() => {
    const element = canvas.current
    const context = reducesMotion() ? null : element?.getContext('2d')
    if (!element || !context) {
      latestOnEnd.current()
      return undefined
    }
    const pieces = confettiPieces(PIECE_COUNT, COLORS.length)
    let start: number | null = null
    let frame = 0
    const draw = (now: number) => {
      start ??= now
      const seconds = (now - start) / 1_000
      if (seconds >= DURATION_SECONDS) {
        latestOnEnd.current()
        return
      }
      const { innerWidth: width, innerHeight: height, devicePixelRatio: ratio } = window
      // Giving a size also erases the previous frame
      element.width = Math.round(width * ratio)
      element.height = Math.round(height * ratio)
      context.globalAlpha = Math.min((DURATION_SECONDS - seconds) / FADE_SECONDS, 1)
      for (const piece of pieces) {
        const place = placeAt(piece, seconds)
        const pieceWidth = piece.size * place.widthShare
        const pieceHeight = piece.size * HEIGHT_RATIO
        context.setTransform(ratio, 0, 0, ratio, 0, 0)
        context.translate(width / 2 + place.x, height * CENTER_Y + place.y)
        context.rotate(place.angle)
        context.fillStyle = COLORS[piece.colorIndex] ?? ''
        context.fillRect(-pieceWidth / 2, -pieceHeight / 2, pieceWidth, pieceHeight)
      }
      frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [])

  return createPortal(
    <canvas ref={canvas} className={styles.confetti} aria-hidden="true" data-testid="confetti" />,
    document.body,
  )
}
