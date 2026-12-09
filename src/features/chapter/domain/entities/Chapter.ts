// A chapter of a course, same fields as ChapterModel.kt
export interface Chapter {
  readonly id: string
  readonly courseId: string
  readonly title: string
  // Order chosen by the user, from 0
  readonly position: number
  // Creation time in epoch milliseconds
  readonly createdAt: number
  // Teachers of the course who teach this chapter
  readonly teacherIds: readonly string[]
  // Choice made on the chapter itself
  readonly isPublic: boolean
  // Really in the library: the chapter and its course are public
  readonly isShared: boolean
  // Id of the library item it was copied from, empty otherwise
  readonly sourceId: string
}
