import { mondayOf, todayIso } from '../../../../core/utils/dates'
import type { ImageUsageRepository } from '../../domain/repositories/ImageUsageRepository'
import type { ImageUsage, ImageUsageDataSource } from '../datasources/ImageUsageDataSource'

export class ImageUsageRepositoryImpl implements ImageUsageRepository {
  readonly #dataSource: ImageUsageDataSource
  readonly #today: () => string

  constructor(dataSource: ImageUsageDataSource, today: () => string = todayIso) {
    this.#dataSource = dataSource
    this.#today = today
  }

  observeSentThisWeek(userId: string, listener: (count: number) => void): () => void {
    return this.#dataSource.observe(userId, (usage) => listener(this.#countOf(usage)))
  }

  async getSentThisWeek(userId: string): Promise<number> {
    return this.#countOf(await this.#dataSource.get(userId))
  }

  async recordSent(userId: string, count: number): Promise<void> {
    const week = mondayOf(this.#today())
    const saved = await this.#dataSource.get(userId)
    this.#dataSource.add(userId, week, count, saved.week !== week)
  }

  // A count saved during another week is worth nothing any more
  #countOf(usage: ImageUsage): number {
    return usage.week === mondayOf(this.#today()) ? usage.count : 0
  }
}
