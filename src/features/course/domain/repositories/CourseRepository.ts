import type { ArgbColor } from '../../../../core/utils/color'
import type { ChapterSortOrder, Course, Teacher } from '../entities/Course'

export interface CourseRepository {
  // Sorted by name, French order
  observeCourses(userId: string, listener: (courses: readonly Course[]) => void): () => void
  getCourses(userId: string): Promise<readonly Course[]>
  addCourse(userId: string, course: Course): Promise<void>
  // Changes the name, the color and the chapter numbering
  updateCourse(
    userId: string,
    id: string,
    changes: { name: string; color: ArgbColor; numberedChapters: boolean },
  ): Promise<void>
  updateChapterSortOrder(userId: string, id: string, order: ChapterSortOrder): Promise<void>
  updateTeachers(userId: string, id: string, teachers: readonly Teacher[]): Promise<void>
  // Lists the course in another year or period
  moveCourse(userId: string, id: string, yearId: string, period: number): Promise<void>
  // Public: in the library, with its chapters, definitions and flashcards
  // except the private ones
  setVisibility(userId: string, id: string, isPublic: boolean): Promise<void>
  deleteCourses(userId: string, ids: ReadonlySet<string>): Promise<void>
}
