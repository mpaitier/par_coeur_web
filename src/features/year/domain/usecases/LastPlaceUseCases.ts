import type { YearPlace } from '../entities/StudyYear'
import type { LastPlaceRepository } from '../repositories/LastPlaceRepository'

// Where the site opens: the last period shown, unless the user went back to
// the years
export class LastPlaceUseCases {
  readonly #repository: LastPlaceRepository

  constructor(repository: LastPlaceRepository) {
    this.#repository = repository
  }

  get(): YearPlace | null {
    return this.#repository.get()
  }

  save(place: YearPlace): void {
    this.#repository.set(place)
  }

  clear(): void {
    this.#repository.clear()
  }
}
