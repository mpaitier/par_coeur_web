import { act } from '@testing-library/react'
import { testUser } from '../../../../test/FakeAuthRepository'
import type { FakeImageRepository } from '../../../../test/FakeImageRepository'
import { renderApp, TEST_USER_ID } from '../../../../test/renderApp'

const DAY = 24 * 60 * 60 * 1000
const NOW = new Date('2026-12-26T12:00:00Z').getTime()
const KEY = `image_cleanup_${TEST_USER_ID}`

beforeEach(() => vi.useFakeTimers({ now: NOW }))
afterEach(() => vi.useRealTimers())

async function openForAMinute() {
  const { imageRepository } = renderApp({ path: '/accueil', user: testUser() })
  await act(() => vi.advanceTimersByTimeAsync(60_000))
  return imageRepository as FakeImageRepository
}

// In this order: the clean-up runs at most once per opening of the site, and
// the tests of a file share the same opening
test('nothing is listed again during the week', async () => {
  localStorage.setItem(KEY, String(NOW - 6 * DAY))
  expect((await openForAMinute()).lastUsedPaths).toBeNull()
  expect(localStorage.getItem(KEY)).toBe(String(NOW - 6 * DAY))
})

test('it runs again after a week, and keeps the date', async () => {
  localStorage.setItem(KEY, String(NOW - 7 * DAY))
  expect((await openForAMinute()).lastUsedPaths).toEqual(new Set())
  expect(Number(localStorage.getItem(KEY))).toBeGreaterThanOrEqual(NOW)
})
