import type { LibraryEntry } from '../features/library/domain/entities/LibraryEntry'
import type { Chapter } from '../features/chapter/domain/entities/Chapter'
import type { Course } from '../features/course/domain/entities/Course'
import type {
  DefinitionProgress,
  DefinitionText,
} from '../features/definition/data/models/DefinitionModels'
import type { Deadline } from '../features/deadline/domain/entities/Deadline'
import type {
  FlashcardProgress,
  FlashcardText,
} from '../features/flashcard/data/models/FlashcardModels'
import type { StudyYear } from '../features/year/domain/entities/StudyYear'

export const testYear = (overrides: Partial<StudyYear> = {}): StudyYear => ({
  id: 'year-1',
  level: 'FIRST',
  naming: 'DEGREE',
  color: -12627531,
  periodType: 'SEMESTER',
  createdAt: 1,
  ...overrides,
})

export const testCourse = (overrides: Partial<Course> = {}): Course => ({
  id: 'course-1',
  name: 'Électronique',
  color: -769226,
  numberedChapters: false,
  chapterSortOrder: 'CREATION',
  teachers: [],
  isPublic: false,
  sourceId: '',
  yearId: 'year-1',
  period: 1,
  ...overrides,
})

export const testChapter = (overrides: Partial<Chapter> = {}): Chapter => ({
  id: 'chapter-1',
  courseId: 'course-1',
  title: 'Diodes',
  position: 0,
  createdAt: 1,
  teacherIds: [],
  isPublic: true,
  isShared: false,
  sourceId: '',
  ...overrides,
})

export const testDefinitionText = (overrides: Partial<DefinitionText> = {}): DefinitionText => ({
  id: 'definition-1',
  chapterId: 'chapter-1',
  term: 'Diode',
  content: 'Composant qui ne laisse passer le courant que dans un sens.',
  isPublic: true,
  isShared: false,
  sourceId: '',
  images: [],
  createdAt: 0,
  ...overrides,
})

export const testProgress = (overrides: Partial<DefinitionProgress> = {}): DefinitionProgress => ({
  definitionId: 'definition-1',
  level: 'LEVEL_4',
  practiceDates: [],
  ...overrides,
})

export const testDeadline = (overrides: Partial<Deadline> = {}): Deadline => ({
  id: 'deadline-1',
  courseId: 'course-1',
  title: 'Partiel',
  date: '2027-01-12',
  chapterIds: [],
  reminderDays: [7],
  ...overrides,
})

export const testFlashcardText = (overrides: Partial<FlashcardText> = {}): FlashcardText => ({
  id: 'flashcard-1',
  chapterId: 'chapter-1',
  question: 'Unité de la tension ?',
  answer: 'Le volt',
  isPublic: true,
  isShared: false,
  sourceId: '',
  createdAt: 0,
  images: [],
  hint: '',
  answerTemplate: '',
  ...overrides,
})

export const testFlashcardProgress = (
  overrides: Partial<FlashcardProgress> = {},
): FlashcardProgress => ({
  flashcardId: 'flashcard-1',
  reviews: [{ result: 'RIGHT', reviewedAt: 1 }],
  ...overrides,
})

export const testLibraryEntry = (overrides: Partial<LibraryEntry> = {}): LibraryEntry => ({
  id: 'course-course-1',
  type: 'COURSE',
  itemId: 'course-1',
  title: 'Électronique',
  courseName: '',
  chapterTitle: '',
  detail: '',
  teachers: [],
  school: 'ISEN',
  promo: '2026',
  author: 'Lucie',
  ownerId: '',
  level: 'FIRST',
  naming: 'DEGREE',
  periodType: 'SEMESTER',
  period: 1,
  keywords: [],
  ...overrides,
})
