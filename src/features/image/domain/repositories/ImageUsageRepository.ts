// How many images the user sent from a device this week, whichever phone or
// browser they used. Starts again from 0 every Monday. Same as
// ImageUsageRepository.kt.
export interface ImageUsageRepository {
  // Calls listener now and at every change; returns the function that stops it
  observeSentThisWeek(userId: string, listener: (count: number) => void): () => void
  getSentThisWeek(userId: string): Promise<number>
  recordSent(userId: string, count: number): Promise<void>
}
