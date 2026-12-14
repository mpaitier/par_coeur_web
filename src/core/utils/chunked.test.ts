import { chunked } from './chunked'

test('the items are split in groups of the given size, in order', () => {
  expect(chunked([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]])
  expect(chunked([1, 2], 450)).toEqual([[1, 2]])
  expect(chunked([], 450)).toEqual([])
  expect(
    chunked(
      Array.from({ length: 1000 }, (_, i) => i),
      450,
    ).map((it) => it.length),
  ).toEqual([450, 450, 100])
})
