import type { ListStore } from '../../../../core/storage/ListStore'
import type { ArgbColor } from '../../../../core/utils/color'
import type { ChapterSortOrder, Course, Teacher } from '../../domain/entities/Course'
import type { CourseRepository } from '../../domain/repositories/CourseRepository'

// French collation, so that "Économie" comes before "Histoire"
const collator = new Intl.Collator('fr')
const byName = (a: Course, b: Course): number => collator.compare(a.name, b.name)

export class CourseRepositoryImpl implements CourseRepository {
  readonly #store: ListStore<Course>

  constructor(store: ListStore<Course>) {
    this.#store = store
  }

  observeCourses(userId: string, listener: (courses: readonly Course[]) => void): () => void {
    return this.#store.observe(userId, (courses) => listener([...courses].sort(byName)))
  }

  async getCourses(userId: string): Promise<readonly Course[]> {
    return [...(await this.#store.getAll(userId))].sort(byName)
  }

  addCourse(userId: string, course: Course): Promise<void> {
    return this.#store.update(userId, (courses) => [...courses, course])
  }

  updateCourse(
    userId: string,
    id: string,
    changes: { name: string; color: ArgbColor; numberedChapters: boolean },
  ): Promise<void> {
    return this.#change(userId, id, (course) => ({ ...course, ...changes }))
  }

  updateChapterSortOrder(userId: string, id: string, order: ChapterSortOrder): Promise<void> {
    return this.#change(userId, id, (course) => ({ ...course, chapterSortOrder: order }))
  }

  updateTeachers(userId: string, id: string, teachers: readonly Teacher[]): Promise<void> {
    return this.#change(userId, id, (course) => ({ ...course, teachers }))
  }

  moveCourse(userId: string, id: string, yearId: string, period: number): Promise<void> {
    return this.#change(userId, id, (course) => ({ ...course, yearId, period }))
  }

  setVisibility(userId: string, id: string, isPublic: boolean): Promise<void> {
    return this.#change(userId, id, (course) => ({ ...course, isPublic }))
  }

  deleteCourses(userId: string, ids: ReadonlySet<string>): Promise<void> {
    if (ids.size === 0) return Promise.resolve()
    return this.#store.update(userId, (courses) => courses.filter((it) => !ids.has(it.id)))
  }

  #change(userId: string, id: string, transform: (course: Course) => Course): Promise<void> {
    return this.#store.update(userId, (courses) =>
      courses.map((course) => (course.id === id ? transform(course) : course)),
    )
  }
}
