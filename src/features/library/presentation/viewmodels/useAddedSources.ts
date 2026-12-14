import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { AddedSources } from '../../domain/entities/PublicContent'
import { addedSources } from '../../domain/usecases/LibraryUseCases'

// What the user already copied, from the sourceId of their own items: updated
// at once after a copy or a deletion, so "already added" follows
export function useAddedSources(userId: string): AddedSources {
  const container = useAppContainer()
  const [courses, setCourses] = useState<readonly Course[]>([])
  const [chapters, setChapters] = useState<readonly Chapter[]>([])
  const [definitions, setDefinitions] = useState<readonly Definition[]>([])
  const [flashcards, setFlashcards] = useState<readonly Flashcard[]>([])

  useEffect(
    () => container.courseRepository.observeCourses(userId, setCourses),
    [container, userId],
  )
  useEffect(
    () => container.chapterRepository.observeChapters(userId, setChapters),
    [container, userId],
  )
  useEffect(
    () => container.definitionRepository.observeDefinitions(userId, setDefinitions),
    [container, userId],
  )
  useEffect(
    () => container.flashcardRepository.observeFlashcards(userId, setFlashcards),
    [container, userId],
  )

  return useMemo(
    () => addedSources(courses, chapters, definitions, flashcards),
    [courses, chapters, definitions, flashcards],
  )
}
