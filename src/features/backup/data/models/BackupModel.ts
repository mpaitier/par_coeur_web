import { DEFAULT_COURSE_COLOR, CHAPTER_SORT_ORDERS } from '../../../course/domain/entities/Course'
import type { Course } from '../../../course/domain/entities/Course'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import { DEFAULT_REMINDER_DAYS, type Deadline } from '../../../deadline/domain/entities/Deadline'
import type { NewDefinition } from '../../../definition/domain/entities/Definition'
import {
  FLASHCARD_RESULTS,
  type Flashcard,
  type FlashcardReview,
} from '../../../flashcard/domain/entities/Flashcard'
import { IMAGE_ORIGINS, type ElementImage } from '../../../image/domain/entities/ElementImage'
import { LEARNING_LEVELS } from '../../../learning/domain/entities/LearningLevel'
import { PERIOD_TYPES } from '../../../year/domain/entities/PeriodType'
import {
  DEFAULT_YEAR_COLOR,
  LEVEL_NAMINGS,
  STUDY_LEVELS,
  type StudyYear,
} from '../../../year/domain/entities/StudyYear'
import { BackupException, type AccountBackup } from '../../domain/entities/AccountBackup'

// The JSON file of a backup, the same as BackupModel.kt so that a file
// exported by the app imports on the site and the other way round. Every field
// has a default value: older files can still be imported. The enums are saved
// by name, the dates as epoch milliseconds, except the date of a deadline
// ("2027-01-15").
export const BACKUP_APP = 'par-coeur'
export const BACKUP_VERSION = 1

// imagePaths: path in the ZIP of each stored image, by url; empty for a JSON
// alone. The keys are in the order of BackupModel.kt.
export function toBackupModel(
  backup: AccountBackup,
  imagePaths: ReadonlyMap<string, string> = new Map(),
) {
  const image = (it: ElementImage) => ({
    url: it.url,
    origin: it.origin,
    file: imagePaths.get(it.url) ?? '',
  })
  return {
    app: BACKUP_APP,
    version: BACKUP_VERSION,
    exportedAt: backup.exportedAt,
    profile: { username: backup.username, school: backup.school, promo: backup.promo },
    years: backup.years.map((it) => ({
      id: it.id,
      level: it.level,
      naming: it.naming,
      color: it.color,
      periodType: it.periodType,
      createdAt: it.createdAt,
    })),
    courses: backup.courses.map((it) => ({
      id: it.id,
      name: it.name,
      color: it.color,
      numberedChapters: it.numberedChapters,
      chapterSortOrder: it.chapterSortOrder,
      teachers: it.teachers.map((teacher) => ({ id: teacher.id, name: teacher.name })),
      isPublic: it.isPublic,
      yearId: it.yearId,
      period: it.period,
    })),
    chapters: backup.chapters.map((it) => ({
      id: it.id,
      courseId: it.courseId,
      title: it.title,
      position: it.position,
      createdAt: it.createdAt,
      teacherIds: [...it.teacherIds],
      isPublic: it.isPublic,
      isShared: it.isShared,
    })),
    definitions: backup.definitions.map((it) => ({
      id: it.id,
      chapterId: it.chapterId,
      term: it.term,
      content: it.content,
      level: it.level,
      practiceDates: [...it.practiceDates],
      isPublic: it.isPublic,
      isShared: it.isShared,
      images: it.images.map(image),
    })),
    flashcards: backup.flashcards.map((it) => ({
      id: it.id,
      chapterId: it.chapterId,
      question: it.question,
      answer: it.answer,
      reviews: it.reviews.map((review) => ({
        result: review.result,
        reviewedAt: review.reviewedAt,
      })),
      isPublic: it.isPublic,
      isShared: it.isShared,
      createdAt: it.createdAt,
      images: it.images.map(image),
      hint: it.hint,
      answerTemplate: it.answerTemplate,
    })),
    deadlines: backup.deadlines.map((it) => ({
      id: it.id,
      courseId: it.courseId,
      title: it.title,
      date: it.date,
      chapterIds: [...it.chapterIds],
      reminderDays: [...it.reminderDays],
    })),
  }
}

// Readers with the default values of BackupModel.kt
type Json = Record<string, unknown>
const object = (value: unknown): Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value) ? (value as Json) : {}
const list = (value: unknown): Json[] => (Array.isArray(value) ? value.map(object) : [])
const text = (value: unknown, fallback = ''): string =>
  typeof value === 'string' ? value : fallback
const int = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isInteger(value) ? value : fallback
const bool = (value: unknown, fallback: boolean): boolean =>
  typeof value === 'boolean' ? value : fallback
const texts = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((it): it is string => typeof it === 'string') : []
const ints = (value: unknown): number[] =>
  Array.isArray(value)
    ? value.filter((it): it is number => typeof it === 'number' && Number.isInteger(it))
    : []
// A value this version does not know takes the default
const oneOf = <T extends string>(values: readonly T[], value: unknown, fallback: T): T =>
  values.find((it) => it === value) ?? fallback

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

// files: the files of the ZIP, by path ("images/3.jpg"); empty for a JSON
// alone. Throws NOT_A_BACKUP for a file of another app, NEWER_VERSION for a
// format this version cannot read.
export function fromBackupModel(
  json: unknown,
  files: ReadonlyMap<string, Blob> = new Map(),
): AccountBackup {
  const root = object(json)
  // Every file exported by the app or the site starts with "app": "par-coeur"
  if (root.app !== BACKUP_APP) throw new BackupException('NOT_A_BACKUP')
  if (int(root.version, BACKUP_VERSION) > BACKUP_VERSION) {
    throw new BackupException('NEWER_VERSION')
  }
  const imageFiles = new Map<string, Blob>()
  const image = (model: Json): ElementImage => {
    const url = text(model.url)
    const file = files.get(text(model.file))
    if (file) imageFiles.set(url, file)
    return { url, origin: oneOf(IMAGE_ORIGINS, model.origin, 'LINK'), storagePath: '' }
  }
  const profile = object(root.profile)

  const years = list(root.years).map((it): StudyYear => ({
    id: text(it.id),
    level: oneOf(STUDY_LEVELS, it.level, 'FIRST'),
    naming: oneOf(LEVEL_NAMINGS, it.naming, 'DEGREE'),
    color: int(it.color) === 0 ? DEFAULT_YEAR_COLOR : int(it.color),
    periodType: oneOf(PERIOD_TYPES, it.periodType, 'SEMESTER'),
    createdAt: int(it.createdAt),
  }))
  const courses = list(root.courses).map((it): Course => ({
    id: text(it.id),
    name: text(it.name),
    color: int(it.color) === 0 ? DEFAULT_COURSE_COLOR : int(it.color),
    numberedChapters: bool(it.numberedChapters, false),
    chapterSortOrder: oneOf(CHAPTER_SORT_ORDERS, it.chapterSortOrder, 'CREATION'),
    teachers: list(it.teachers).map((teacher) => ({
      id: text(teacher.id),
      name: text(teacher.name),
    })),
    isPublic: bool(it.isPublic, false),
    sourceId: '',
    yearId: text(it.yearId),
    period: int(it.period),
  }))
  const chapters = list(root.chapters).map((it): Chapter => ({
    id: text(it.id),
    courseId: text(it.courseId),
    title: text(it.title),
    position: int(it.position),
    createdAt: int(it.createdAt),
    teacherIds: texts(it.teacherIds),
    isPublic: bool(it.isPublic, true),
    isShared: bool(it.isShared, false),
    sourceId: '',
  }))
  const definitions = list(root.definitions).map((it): NewDefinition => ({
    id: text(it.id),
    chapterId: text(it.chapterId),
    term: text(it.term),
    content: text(it.content),
    isPublic: bool(it.isPublic, true),
    isShared: bool(it.isShared, false),
    sourceId: '',
    images: list(it.images).map(image),
    level: oneOf(LEARNING_LEVELS, it.level, 'NOT_STARTED'),
    practiceDates: ints(it.practiceDates),
  }))
  const flashcards = list(root.flashcards).map((it): Flashcard => ({
    id: text(it.id),
    chapterId: text(it.chapterId),
    question: text(it.question),
    answer: text(it.answer),
    // A review whose result this version does not know is left out
    reviews: list(it.reviews).flatMap((review): FlashcardReview[] => {
      const result = FLASHCARD_RESULTS.find((value) => value === review.result)
      return result ? [{ result, reviewedAt: int(review.reviewedAt) }] : []
    }),
    isPublic: bool(it.isPublic, true),
    isShared: bool(it.isShared, false),
    sourceId: '',
    createdAt: int(it.createdAt),
    images: list(it.images).map(image),
    hint: text(it.hint),
    answerTemplate: text(it.answerTemplate),
  }))
  // A deadline without a readable date is left out
  const deadlines = list(root.deadlines).flatMap((it): Deadline[] => {
    const date = text(it.date)
    if (!ISO_DATE.test(date)) return []
    const reminderDays = ints(it.reminderDays)
    return [
      {
        id: text(it.id),
        courseId: text(it.courseId),
        title: text(it.title),
        date,
        chapterIds: texts(it.chapterIds),
        reminderDays: reminderDays.length > 0 ? reminderDays : DEFAULT_REMINDER_DAYS,
      },
    ]
  })

  return {
    exportedAt: int(root.exportedAt),
    username: text(profile.username),
    school: text(profile.school),
    promo: text(profile.promo),
    years,
    courses,
    chapters,
    definitions,
    flashcards,
    deadlines,
    imageFiles,
  }
}
