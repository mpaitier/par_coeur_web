// How fast the air slows a piece down, per second
const DRAG = 2.5
// Speeds in pixels per second: thrown by the explosion, then falling
const THROW = { min: 250, max: 1_500 }
const FALL = { min: 220, max: 380 }
// Part of the throw that sends every piece upwards, to open like a fountain
const LIFT = 350
const SIZE = { min: 6, max: 11 }
const MAX_TURNS_PER_SECOND = 1.5
const FLIPS_PER_TURN = 1.3
const FULL_TURN = 2 * Math.PI

// One piece of paper, same as ConfettiPiece.kt. Its place is computed from the
// time since the explosion, so nothing is remembered from one frame to the next.
export interface ConfettiPiece {
  readonly throwX: number
  readonly throwY: number
  readonly fallSpeed: number
  readonly size: number
  readonly turnsPerSecond: number
  // In radians
  readonly startAngle: number
  readonly colorIndex: number
}

// Where a piece is, from the center of the explosion, y going down. widthShare
// is the visible part of its width, from 0 (seen from the side) to 1.
export interface ConfettiPlace {
  readonly x: number
  readonly y: number
  readonly angle: number
  readonly widthShare: number
}

// Pieces thrown in every direction, with colors taken among colorCount
export function confettiPieces(
  count: number,
  colorCount: number,
  random: () => number = Math.random,
): ConfettiPiece[] {
  const between = ({ min, max }: { min: number; max: number }) => min + random() * (max - min)
  return Array.from({ length: count }, () => {
    const direction = random() * FULL_TURN
    const speed = between(THROW)
    return {
      throwX: Math.cos(direction) * speed,
      throwY: Math.sin(direction) * speed - LIFT,
      fallSpeed: between(FALL),
      size: between(SIZE),
      turnsPerSecond: between({ min: -MAX_TURNS_PER_SECOND, max: MAX_TURNS_PER_SECOND }),
      startAngle: random() * FULL_TURN,
      colorIndex: Math.floor(random() * colorCount),
    }
  })
}

// The throw fades with the drag, until only the fall is left
export function placeAt(piece: ConfettiPiece, seconds: number): ConfettiPlace {
  // Seconds covered at full speed that go as far as the slowed throw
  const travel = (1 - Math.exp(-DRAG * seconds)) / DRAG
  const turned = FULL_TURN * piece.turnsPerSecond * seconds
  return {
    x: piece.throwX * travel,
    y: piece.throwY * travel + piece.fallSpeed * (seconds - travel),
    angle: piece.startAngle + turned,
    widthShare: Math.abs(Math.cos(piece.startAngle + turned * FLIPS_PER_TURN)),
  }
}
