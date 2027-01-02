import { confettiPieces, placeAt } from './confettiPieces'

// Always the same pieces
function seeded() {
  let value = 1
  return () => {
    value = (value * 16_807) % 2_147_483_647
    return value / 2_147_483_647
  }
}

const pieces = confettiPieces(200, 7, seeded())
const at = (seconds: number) => pieces.map((it) => placeAt(it, seconds))

test('every piece starts from the center of the explosion', () => {
  for (const place of at(0)) {
    expect(place.x).toBeCloseTo(0)
    expect(place.y).toBeCloseTo(0)
  }
})

test('the explosion goes both ways and up, then everything falls', () => {
  const early = at(0.3)
  expect(Math.min(...early.map((it) => it.x))).toBeLessThan(-50)
  expect(Math.max(...early.map((it) => it.x))).toBeGreaterThan(50)
  expect(Math.min(...early.map((it) => it.y))).toBeLessThan(-50)
  const before = at(3)
  expect(at(4).every((it, index) => it.y > before[index]!.y)).toBe(true)
})

test('the colors and the widths stay in their range', () => {
  expect(pieces.every((it) => it.colorIndex >= 0 && it.colorIndex < 7)).toBe(true)
  expect(at(1.7).every((it) => it.widthShare >= 0 && it.widthShare <= 1)).toBe(true)
})
