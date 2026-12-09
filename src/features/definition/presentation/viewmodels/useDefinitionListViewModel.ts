import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import { chapterNumbers } from '../../../chapter/domain/usecases/ChapterOrder'
import type { Course } from '../../../course/domain/entities/Course'
import { ObserveCoursesUseCase } from '../../../course/domain/usecases/CourseUseCases'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import {
  AddFlashcardUseCase,
  flashcardsOfChapter,
} from '../../../flashcard/domain/usecases/FlashcardUseCases'
import type { Definition } from '../../domain/entities/Definition'
import {
  AddDefinitionUseCase,
  definitionsOfChapter,
} from '../../domain/usecases/DefinitionUseCases'

export type DefinitionListUiState =
  | { readonly status: 'LOADING' }
  | { readonly status: 'NOT_FOUND' }
  | {
      readonly status: 'READY'
      readonly course: Course
      readonly chapter: Chapter
      // undefined when the course does not number its chapters
      readonly number: number | undefined
      readonly definitions: readonly Definition[]
      readonly flashcards: readonly Flashcard[]
    }

// A chapter and its two tabs, definitions and flashcards, like
// DefinitionListViewModel on Android
export function useDefinitionListViewModel(userId: string, chapterId: string) {
  const { courseRepository, chapterRepository, definitionRepository, flashcardRepository } =
    useAppContainer()
  const actions = useMemo(
    () => ({
      observeCourses: new ObserveCoursesUseCase(courseRepository),
      addDefinition: new AddDefinitionUseCase(definitionRepository, chapterRepository),
      addFlashcard: new AddFlashcardUseCase(flashcardRepository, chapterRepository),
    }),
    [courseRepository, chapterRepository, definitionRepository, flashcardRepository],
  )
  const [courses, setCourses] = useState<readonly Course[] | null>(null)
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null)
  const [definitions, setDefinitions] = useState<readonly Definition[] | null>(null)
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)

  useEffect(() => actions.observeCourses.execute(userId, setCourses), [actions, userId])
  useEffect(
    () => chapterRepository.observeChapters(userId, setChapters),
    [chapterRepository, userId],
  )
  useEffect(
    () => definitionRepository.observeDefinitions(userId, setDefinitions),
    [definitionRepository, userId],
  )
  useEffect(
    () => flashcardRepository.observeFlashcards(userId, setFlashcards),
    [flashcardRepository, userId],
  )

  const state = useMemo((): DefinitionListUiState => {
    if (courses === null || chapters === null || definitions === null || flashcards === null) {
      return { status: 'LOADING' }
    }
    const chapter = chapters.find((it) => it.id === chapterId)
    const course = chapter && courses.find((it) => it.id === chapter.courseId)
    if (!chapter || !course) return { status: 'NOT_FOUND' }
    const number = course.numberedChapters
      ? chapterNumbers(chapters.filter((it) => it.courseId === course.id)).get(chapter.id)
      : undefined
    return {
      status: 'READY',
      course,
      chapter,
      number,
      definitions: definitionsOfChapter(definitions, chapterId),
      flashcards: flashcardsOfChapter(flashcards, chapterId),
    }
  }, [courses, chapters, definitions, flashcards, chapterId])

  return {
    state,
    // Resolves with the saved term, to show it under the form
    addDefinition: async (term: string, content: string): Promise<string | null> =>
      (await actions.addDefinition.execute(userId, chapterId, term, content))?.term ?? null,
    addFlashcard: async (question: string, answer: string): Promise<string | null> =>
      (await actions.addFlashcard.execute(userId, chapterId, question, answer))?.question ?? null,
  }
}
