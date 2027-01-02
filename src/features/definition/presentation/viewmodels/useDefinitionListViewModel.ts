import type { FlashcardDraft } from '../../../flashcard/presentation/viewmodels/flashcardDraft'
import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import { chapterNumbers } from '../../../chapter/domain/usecases/ChapterOrder'
import type { Course } from '../../../course/domain/entities/Course'
import { ObserveCoursesUseCase } from '../../../course/domain/usecases/CourseUseCases'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import {
  selectFlashcardSort,
  type FlashcardSort,
  type FlashcardSortOrder,
} from '../../../flashcard/domain/entities/FlashcardSort'
import {
  AddFlashcardUseCase,
  flashcardsOfChapter,
  sortFlashcards,
} from '../../../flashcard/domain/usecases/FlashcardUseCases'
import type { Definition } from '../../domain/entities/Definition'
import {
  AddDefinitionUseCase,
  definitionsOfChapter,
} from '../../domain/usecases/DefinitionUseCases'
import type { ImageInput } from '../../../image/domain/entities/ElementImage'
import {
  useImageEditing,
  type SaveOutcome,
} from '../../../image/presentation/viewmodels/useImageEditing'
import { ResetLearningUseCase } from '../../../learning/domain/usecases/ResetLearningUseCase'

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
      // In the order chosen with flashcardSort
      readonly flashcards: readonly Flashcard[]
      readonly flashcardSort: FlashcardSort
    }

// A chapter and its two tabs, definitions and flashcards, like
// DefinitionListViewModel on Android
export function useDefinitionListViewModel(userId: string, chapterId: string) {
  const {
    courseRepository,
    chapterRepository,
    definitionRepository,
    flashcardRepository,
    settingsRepository,
  } = useAppContainer()
  const actions = useMemo(
    () => ({
      observeCourses: new ObserveCoursesUseCase(courseRepository),
      reset: new ResetLearningUseCase(definitionRepository),
      addDefinition: new AddDefinitionUseCase(definitionRepository, chapterRepository),
      addFlashcard: new AddFlashcardUseCase(flashcardRepository, chapterRepository),
    }),
    [courseRepository, chapterRepository, definitionRepository, flashcardRepository],
  )
  const [courses, setCourses] = useState<readonly Course[] | null>(null)
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null)
  const [definitions, setDefinitions] = useState<readonly Definition[] | null>(null)
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)
  const [flashcardSort, setFlashcardSort] = useState(() => settingsRepository.getFlashcardSort())
  const images = useImageEditing(userId)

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
      flashcards: sortFlashcards(flashcardsOfChapter(flashcards, chapterId), flashcardSort),
      flashcardSort,
    }
  }, [courses, chapters, definitions, flashcards, chapterId, flashcardSort])

  return {
    state,
    // The order already used is flipped, another one starts in its default direction
    selectFlashcardSort: (order: FlashcardSortOrder) => {
      const next = selectFlashcardSort(flashcardSort, order)
      setFlashcardSort(next)
      settingsRepository.setFlashcardSort(next)
    },
    // Every definition of the chapter back to the first level; the flashcards do not change
    resetDefinitions: () => actions.reset.chapter(userId, chapterId),
    imageQuota: images.quota,
    // Sends the picked images, then saves the definition. The outcome gives
    // the saved term, to show it under the form.
    addDefinition: async (
      term: string,
      content: string,
      inputs: readonly ImageInput[],
    ): Promise<SaveOutcome> => {
      if (term.trim() === '' || content.trim() === '') return { status: 'INVALID' }
      const prepared = await images.prepare([], inputs)
      if (!prepared.ok) return { status: 'FAILED', error: prepared.error }
      const added = await actions.addDefinition.execute(
        userId,
        chapterId,
        term,
        content,
        '',
        prepared.images,
      )
      return added ? { status: 'SAVED', label: added.term } : { status: 'INVALID' }
    },
    // Same for a flashcard, whose images go with the question
    addFlashcard: async (
      draft: FlashcardDraft,
      inputs: readonly ImageInput[],
    ): Promise<SaveOutcome> => {
      if (draft.question.trim() === '' || draft.answer.trim() === '') return { status: 'INVALID' }
      const prepared = await images.prepare([], inputs)
      if (!prepared.ok) return { status: 'FAILED', error: prepared.error }
      const added = await actions.addFlashcard.execute(
        userId,
        chapterId,
        draft.question,
        draft.answer,
        '',
        prepared.images,
        draft,
      )
      return added ? { status: 'SAVED', label: added.question } : { status: 'INVALID' }
    },
  }
}
