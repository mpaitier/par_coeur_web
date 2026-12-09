import type { DiffKind, DiffSegment } from '../entities/Exercise'

// Character by character comparison of the expected text and the written
// one, based on their longest common subsequence. Consecutive characters of
// the same kind are grouped in one segment. Same as TextDiff.kt.
export function diffCharacters(expected: string, written: string): DiffSegment[] {
  const rows = expected.length
  const columns = written.length
  // common[i][j]: length of the longest common subsequence of expected[i:] and written[j:]
  const common = Array.from({ length: rows + 1 }, () => new Int32Array(columns + 1))
  const at = (i: number, j: number): number => common[i]?.[j] ?? 0
  for (let i = rows - 1; i >= 0; i--) {
    const row = common[i] as Int32Array
    for (let j = columns - 1; j >= 0; j--) {
      row[j] =
        expected[i] === written[j] ? at(i + 1, j + 1) + 1 : Math.max(at(i + 1, j), at(i, j + 1))
    }
  }

  const segments: { text: string; kind: DiffKind }[] = []
  const append = (kind: DiffKind, char: string) => {
    const last = segments.at(-1)
    if (last && last.kind === kind) last.text += char
    else segments.push({ text: char, kind })
  }

  let i = 0
  let j = 0
  while (i < rows || j < columns) {
    if (i < rows && j < columns && expected[i] === written[j]) {
      append('SAME', expected[i] as string)
      i++
      j++
    } else if (j < columns && (i === rows || at(i, j + 1) >= at(i + 1, j))) {
      append('EXTRA', written[j] as string)
      j++
    } else {
      append('MISSING', expected[i] as string)
      i++
    }
  }
  return segments
}
