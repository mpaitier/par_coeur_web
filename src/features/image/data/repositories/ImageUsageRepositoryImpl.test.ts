import type { ImageUsage, ImageUsageDataSource } from '../datasources/ImageUsageDataSource'
import { ImageUsageRepositoryImpl } from './ImageUsageRepositoryImpl'

class InMemoryDataSource implements ImageUsageDataSource {
  saved: ImageUsage = { week: '', count: 0 }

  observe(_userId: string, listener: (usage: ImageUsage) => void): () => void {
    listener(this.saved)
    return () => undefined
  }

  get(): Promise<ImageUsage> {
    return Promise.resolve(this.saved)
  }

  add(_userId: string, week: string, count: number, isNewWeek: boolean): void {
    this.saved = { week, count: isNewWeek ? count : this.saved.count + count }
  }
}

// The cases of ImageUsageRepositoryTest.kt. 2026-12-26 is a Saturday.
function setup() {
  const clock = { today: '2026-12-26' }
  const dataSource = new InMemoryDataSource()
  return {
    clock,
    dataSource,
    repository: new ImageUsageRepositoryImpl(dataSource, () => clock.today),
  }
}

test('the images sent add up during the week', async () => {
  const { clock, dataSource, repository } = setup()
  expect(await repository.getSentThisWeek('me')).toBe(0)
  await repository.recordSent('me', 3)
  clock.today = '2026-12-27'
  await repository.recordSent('me', 2)
  expect(await repository.getSentThisWeek('me')).toBe(5)
  expect(dataSource.saved.week).toBe('2026-12-21')
})

test('the count starts again on Monday', async () => {
  const { clock, dataSource, repository } = setup()
  await repository.recordSent('me', 50)
  clock.today = '2026-12-28'
  const seen: number[] = []
  repository.observeSentThisWeek('me', (count) => seen.push(count))
  expect(seen).toEqual([0])
  await repository.recordSent('me', 1)
  expect(dataSource.saved).toEqual({ week: '2026-12-28', count: 1 })
})

test('a week over the new year is a single week', async () => {
  const { clock, repository } = setup()
  clock.today = '2026-12-31'
  await repository.recordSent('me', 4)
  clock.today = '2027-01-01'
  expect(await repository.getSentThisWeek('me')).toBe(4)
})
