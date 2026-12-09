import type { Course } from '../entities/Course'

export interface CourseRepository {
  observeCourses(userId: string, listener: (courses: readonly Course[]) => void): () => void
  getCourses(userId: string): Promise<readonly Course[]>
  moveCourse(userId: string, id: string, yearId: string, period: number): Promise<void>
}
