// Gives a number in [0, 1), like Math.random; tests pass a fixed sequence
export type RandomSource = () => number

// Fisher-Yates shuffle, on a copy
export function shuffled<T>(items: readonly T[], random: RandomSource): T[] {
  const copy = [...items]
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[copy[i], copy[j]] = [copy[j] as T, copy[i] as T]
  }
  return copy
}
