// When the images of each user were last cleaned up from this browser, in ms
// (0: never)
export interface ImageCleanupDateRepository {
  get(userId: string): number
  set(userId: string, millis: number): void
}
