import type { ArgbColor } from '../../../../core/utils/color'
import type { ChapterRepository } from '../../../chapter/domain/repositories/ChapterRepository'
import { isPeriodOf } from '../../../year/domain/entities/PeriodType'
import { isUnplaced, type StudyYear, type YearPlace } from '../../../year/domain/entities/StudyYear'
import type { Course } from '../entities/Course'
import type { CourseRepository } from '../repositories/CourseRepository'

export class ObserveCoursesUseCase {
  readonly #repository: CourseRepository

  constructor(repository: CourseRepository) {
    this.#repository = repository
  }

  execute(userId: string, listener: (courses: readonly Course[]) => void): () => void {
    return this.#repository.observeCourses(userId, listener)
  }
}

export interface CourseDraft {
  readonly name: string
  readonly color: ArgbColor
  readonly numberedChapters: boolean
}

// Creates a course in the year and period where it was typed, and returns it
// so the screen can offer to add its teachers. null for a blank name.
export class AddCourseUseCase {
  readonly #repository: CourseRepository
  readonly #newId: () => string

  constructor(repository: CourseRepository, newId: () => string = () => crypto.randomUUID()) {
    this.#repository = repository
    this.#newId = newId
  }

  async execute(userId: string, draft: CourseDraft, place: YearPlace): Promise<Course | null> {
    const name = draft.name.trim()
    if (name === '') return null
    const course: Course = {
      id: this.#newId(),
      name,
      color: draft.color,
      numberedChapters: draft.numberedChapters,
      chapterSortOrder: 'CREATION',
      teachers: [],
      isPublic: false,
      sourceId: '',
      yearId: place.yearId,
      period: place.period,
    }
    await this.#repository.addCourse(userId, course)
    return course
  }
}

// Changes the name, the color and the chapter numbering of a course.
// Turning numbering off also leaves the "by number" sort, which no longer
// makes sense. A blank name changes nothing.
export class UpdateCourseUseCase {
  readonly #repository: CourseRepository

  constructor(repository: CourseRepository) {
    this.#repository = repository
  }

  async execute(userId: string, id: string, draft: CourseDraft): Promise<void> {
    const name = draft.name.trim()
    if (name === '') return
    await this.#repository.updateCourse(userId, id, {
      name,
      color: draft.color,
      numberedChapters: draft.numberedChapters,
    })
    const course = (await this.#repository.getCourses(userId)).find((it) => it.id === id)
    if (!draft.numberedChapters && course?.chapterSortOrder === 'NUMBER') {
      await this.#repository.updateChapterSortOrder(userId, id, 'CREATION')
    }
  }
}

// Lists a course in another year or period; its chapters and progress follow
// it. A period the year does not have is refused.
export class MoveCourseUseCase {
  readonly #repository: CourseRepository

  constructor(repository: CourseRepository) {
    this.#repository = repository
  }

  async execute(
    userId: string,
    id: string,
    place: YearPlace,
    years: readonly StudyYear[],
  ): Promise<void> {
    if (!isUnplaced(place)) {
      const year = years.find((it) => it.id === place.yearId)
      if (!year || !isPeriodOf(year.periodType, place.period)) return
    }
    await this.#repository.moveCourse(userId, id, place.yearId, place.period)
  }
}

// Teachers of a course: add, rename, remove. Same rules as AddTeacherUseCase,
// RenameTeacherUseCase and RemoveTeacherUseCase on Android.
export class TeacherUseCases {
  readonly #repository: CourseRepository
  readonly #chapterRepository: ChapterRepository
  readonly #newId: () => string

  constructor(
    repository: CourseRepository,
    chapterRepository: ChapterRepository,
    newId: () => string = () => crypto.randomUUID(),
  ) {
    this.#repository = repository
    this.#chapterRepository = chapterRepository
    this.#newId = newId
  }

  // A blank name or a name already in the course (case ignored) adds nothing
  async add(userId: string, courseId: string, name: string): Promise<void> {
    const trimmed = name.trim()
    const course = await this.#course(userId, courseId)
    if (!course || trimmed === '') return
    const lower = trimmed.toLocaleLowerCase('fr')
    if (course.teachers.some((it) => it.name.toLocaleLowerCase('fr') === lower)) return
    await this.#repository.updateTeachers(userId, courseId, [
      ...course.teachers,
      { id: this.#newId(), name: trimmed },
    ])
  }

  // The chapters keep the teacher: they point to its id, not its name
  async rename(userId: string, courseId: string, teacherId: string, name: string): Promise<void> {
    const trimmed = name.trim()
    const course = await this.#course(userId, courseId)
    if (!course || trimmed === '') return
    await this.#repository.updateTeachers(
      userId,
      courseId,
      course.teachers.map((it) => (it.id === teacherId ? { ...it, name: trimmed } : it)),
    )
  }

  // Also takes the teacher out of the chapters it taught
  async remove(userId: string, courseId: string, teacherId: string): Promise<void> {
    const course = await this.#course(userId, courseId)
    if (!course) return
    await this.#repository.updateTeachers(
      userId,
      courseId,
      course.teachers.filter((it) => it.id !== teacherId),
    )
    const chapters = await this.#chapterRepository.getChapters(userId)
    for (const chapter of chapters) {
      if (chapter.courseId === courseId && chapter.teacherIds.includes(teacherId)) {
        await this.#chapterRepository.setTeachers(
          userId,
          chapter.id,
          chapter.teacherIds.filter((id) => id !== teacherId),
        )
      }
    }
  }

  async #course(userId: string, courseId: string): Promise<Course | undefined> {
    return (await this.#repository.getCourses(userId)).find((it) => it.id === courseId)
  }
}
