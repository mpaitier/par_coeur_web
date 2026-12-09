import type { ListStore } from '../../../../core/storage/ListStore'
import type { Course } from '../../domain/entities/Course'
import type { CourseRepository } from '../../domain/repositories/CourseRepository'

export class CourseRepositoryImpl implements CourseRepository {
  readonly #store: ListStore<Course>

  constructor(store: ListStore<Course>) {
    this.#store = store
  }

  observeCourses(userId: string, listener: (courses: readonly Course[]) => void): () => void {
    return this.#store.observe(userId, listener)
  }

  getCourses(userId: string): Promise<readonly Course[]> {
    return this.#store.getAll(userId)
  }

  moveCourse(userId: string, id: string, yearId: string, period: number): Promise<void> {
    return this.#store.update(userId, (courses) =>
      courses.map((course) => (course.id === id ? { ...course, yearId, period } : course)),
    )
  }
}
