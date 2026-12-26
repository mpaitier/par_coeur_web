// Images sent during a week, named after the date of its Monday (2026-12-21).
// Empty when the user has not sent any image yet.
export interface ImageUsage {
  readonly week: string
  readonly count: number
}

// The last week during which a user sent images
export interface ImageUsageDataSource {
  observe(userId: string, listener: (usage: ImageUsage) => void): () => void
  get(userId: string): Promise<ImageUsage>
  // Adds count to the week already saved, or replaces it by a new week
  add(userId: string, week: string, count: number, isNewWeek: boolean): void
}
