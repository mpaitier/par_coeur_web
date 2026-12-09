import type { YearPlace } from '../entities/StudyYear'

// Last period opened, kept in the browser: the site opens there.
// Cleared when the user goes back to the list of years.
export interface LastPlaceRepository {
  get(): YearPlace | null
  set(place: YearPlace): void
  clear(): void
}
