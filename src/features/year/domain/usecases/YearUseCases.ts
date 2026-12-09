import type { CourseRepository } from '../../../course/domain/repositories/CourseRepository'
import type { DeleteCoursesUseCase } from '../../../course/domain/usecases/DeleteCoursesUseCase'
import { convertPeriod } from '../entities/PeriodType'
import type { StudyYear } from '../entities/StudyYear'
import type { LastPlaceRepository } from '../repositories/LastPlaceRepository'
import type { YearChanges, YearRepository } from '../repositories/YearRepository'

export class ObserveYearsUseCase {
  readonly #repository: YearRepository

  constructor(repository: YearRepository) {
    this.#repository = repository
  }

  execute(userId: string, listener: (years: readonly StudyYear[]) => void): () => void {
    return this.#repository.observeYears(userId, listener)
  }
}

// clock gives the current time in epoch milliseconds and newId a new id;
// tests replace them
export class AddYearUseCase {
  readonly #repository: YearRepository
  readonly #clock: () => number
  readonly #newId: () => string

  constructor(
    repository: YearRepository,
    clock: () => number = Date.now,
    newId: () => string = () => crypto.randomUUID(),
  ) {
    this.#repository = repository
    this.#clock = clock
    this.#newId = newId
  }

  async execute(userId: string, draft: YearChanges): Promise<StudyYear> {
    const year: StudyYear = { ...draft, id: this.#newId(), createdAt: this.#clock() }
    await this.#repository.addYear(userId, year)
    return year
  }
}

// Changing semesters for trimesters (or back) moves each course of the year
// to the period of the same season: S1 <-> T1, S2 <-> T3, T2 -> S2
export class UpdateYearUseCase {
  readonly #repository: YearRepository
  readonly #courseRepository: CourseRepository

  constructor(repository: YearRepository, courseRepository: CourseRepository) {
    this.#repository = repository
    this.#courseRepository = courseRepository
  }

  async execute(userId: string, id: string, changes: YearChanges): Promise<void> {
    const previous = (await this.#repository.getYears(userId)).find((year) => year.id === id)
    if (!previous) return
    await this.#repository.updateYear(userId, id, changes)
    if (previous.periodType === changes.periodType) return
    const courses = await this.#courseRepository.getCourses(userId)
    for (const course of courses.filter((it) => it.yearId === id)) {
      const period = convertPeriod(previous.periodType, course.period, changes.periodType)
      if (period !== course.period) {
        await this.#courseRepository.moveCourse(userId, course.id, id, period)
      }
    }
  }
}

// Deleting a year deletes its courses, with their chapters, definitions,
// flashcards and deadlines, like DeleteYearUseCase.kt
export class DeleteYearUseCase {
  readonly #repository: YearRepository
  readonly #courseRepository: CourseRepository
  readonly #deleteCourses: DeleteCoursesUseCase
  readonly #lastPlaceRepository: LastPlaceRepository

  constructor(
    repository: YearRepository,
    courseRepository: CourseRepository,
    deleteCourses: DeleteCoursesUseCase,
    lastPlaceRepository: LastPlaceRepository,
  ) {
    this.#repository = repository
    this.#courseRepository = courseRepository
    this.#deleteCourses = deleteCourses
    this.#lastPlaceRepository = lastPlaceRepository
  }

  async execute(userId: string, id: string): Promise<void> {
    const courses = await this.#courseRepository.getCourses(userId)
    await this.#deleteCourses.execute(
      userId,
      new Set(courses.filter((course) => course.yearId === id).map((course) => course.id)),
    )
    await this.#repository.deleteYear(userId, id)
    if (this.#lastPlaceRepository.get()?.yearId === id) this.#lastPlaceRepository.clear()
  }
}
