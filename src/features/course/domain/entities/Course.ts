import type { ArgbColor } from '../../../../core/utils/color'

// How the chapters of a course are listed. NUMBER only makes sense when the
// course numbers its chapters.
export const CHAPTER_SORT_ORDERS = ['CREATION', 'ALPHABETICAL', 'NUMBER'] as const
export type ChapterSortOrder = (typeof CHAPTER_SORT_ORDERS)[number]

// A teacher of a course. Chapters point to it by id, so renaming it keeps
// them linked.
export interface Teacher {
  readonly id: string
  readonly name: string
}

// A course of the user, same fields as Course.kt
export interface Course {
  readonly id: string
  readonly name: string
  // Shown as a stripe on the course card
  readonly color: ArgbColor
  // Shows a number before each chapter title
  readonly numberedChapters: boolean
  readonly chapterSortOrder: ChapterSortOrder
  // In the order they were added
  readonly teachers: readonly Teacher[]
  // Shared in the library, with the chapters and definitions that are not private
  readonly isPublic: boolean
  // Id of the library item it was copied from; empty when the user created it
  readonly sourceId: string
  // Year and period (from 1) where the course is listed; empty yearId and
  // period 0 for the courses created before years existed
  readonly yearId: string
  readonly period: number
}

export const DEFAULT_COURSE_COLOR: ArgbColor = -14575885 // 0xFF2196F3, Course.DEFAULT_COLOR
