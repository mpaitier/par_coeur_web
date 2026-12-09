import type { ArgbColor } from '../../../../core/utils/color'

// A course of the user. Only what the years need for now: the course
// feature completes it (chapters, teachers, visibility...).
export interface Course {
  readonly id: string
  readonly name: string
  readonly color: ArgbColor
  // Year (document of "years") and period of the course. yearId is empty for
  // the courses created before years existed.
  readonly yearId: string
  readonly period: number
}
