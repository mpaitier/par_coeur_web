import { testChapter, testCourse, testDeadline, testYear } from '../../../test/builders'
import type { ElementImage } from '../../image/domain/entities/ElementImage'
import type { AccountBackup, BackupFolderNames } from '../domain/entities/AccountBackup'

// The same backup as BackupFilesTest.kt on Android
export const storedImage: ElementImage = {
  url: 'https://storage/a.jpg',
  origin: 'UPLOAD',
  storagePath: 'a',
}
export const linkedImage: ElementImage = {
  url: 'https://example.com/b.png',
  origin: 'LINK',
  storagePath: '',
}

export const testBackup: AccountBackup = {
  exportedAt: 42,
  username: 'mathias',
  school: 'ISEN',
  promo: '2026',
  years: [
    testYear({
      id: 'y1',
      level: 'THIRD',
      naming: 'YEAR',
      color: 7,
      periodType: 'TRIMESTER',
      createdAt: 3,
    }),
  ],
  courses: [
    testCourse({
      id: 'c1',
      name: 'Maths',
      teachers: [{ id: 't1', name: 'Mme Martin' }],
      yearId: 'y1',
      period: 2,
    }),
    testCourse({ id: 'c2', name: 'Maths', yearId: 'y1', period: 2 }),
    testCourse({ id: 'c3', name: 'Histoire / Géo', yearId: '', period: 0 }),
  ],
  chapters: [
    testChapter({ id: 'h2', courseId: 'c1', title: 'Dérivées', position: 1 }),
    testChapter({ id: 'h1', courseId: 'c1', title: 'Limites', position: 0, teacherIds: ['t1'] }),
    testChapter({
      id: 'h3',
      courseId: 'c3',
      title: '1914',
      position: 0,
      isPublic: false,
      isShared: true,
    }),
  ],
  definitions: [
    {
      id: 'd1',
      chapterId: 'h1',
      term: 'Limite',
      content: 'Valeur approchée',
      isPublic: true,
      isShared: false,
      sourceId: '',
      images: [storedImage, linkedImage],
      level: 'LEVEL_3_FEW_BLANKS',
      practiceDates: [10, 20],
    },
  ],
  flashcards: [
    {
      id: 'f1',
      chapterId: 'h3',
      question: 'Début ?',
      answer: '1914',
      reviews: [{ result: 'RIGHT', reviewedAt: 30 }],
      isPublic: true,
      isShared: false,
      sourceId: '',
      createdAt: 5,
      images: [storedImage],
      hint: 'Guerre mondiale',
      answerTemplate: 'Année :',
    },
  ],
  deadlines: [
    testDeadline({
      id: 'e1',
      courseId: 'c1',
      title: 'Partiel',
      date: '2027-01-15',
      chapterIds: ['h1'],
      reminderDays: [3],
    }),
  ],
  imageFiles: new Map(),
}

export const testFolders: BackupFolderNames = {
  places: new Map([['y1|2', '3e année · T2']]),
  unplaced: 'Sans année',
}
