import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Profile } from '../../../account/domain/entities/Profile'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Course } from '../../../course/domain/entities/Course'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { StudyYear } from '../../../year/domain/entities/StudyYear'
import { buildLibraryEntries } from '../../domain/usecases/buildLibraryEntries'

// Waits a little after a change: renaming a course changes many entries at once
export const LIBRARY_SYNC_DELAY_MILLIS = 1_500

// Keeps the library entries of the user in step with their data while the
// site is open, like LibrarySync.kt in the app: every change of a course,
// chapter, definition, flashcard, year or of the profile rebuilds the
// entries, and only those that changed are written. Nothing is built before
// every collection is loaded: a chapter not received yet would delete its
// entry. Renders nothing.
export function LibrarySync({ userId }: { readonly userId: string }) {
  const container = useAppContainer()
  const [courses, setCourses] = useState<readonly Course[] | null>(null)
  const [chapters, setChapters] = useState<readonly Chapter[] | null>(null)
  const [definitions, setDefinitions] = useState<readonly Definition[] | null>(null)
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)
  const [years, setYears] = useState<readonly StudyYear[] | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)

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
  useEffect(() => container.yearRepository.observeYears(userId, setYears), [container, userId])
  useEffect(
    () => container.profileRepository.observeProfile(userId, setProfile),
    [container, userId],
  )

  const entries = useMemo(() => {
    if (!courses || !chapters || !definitions || !flashcards || !years || !profile) return null
    // During the profile step: the entries would have no author
    if (profile.username === '') return null
    return buildLibraryEntries(courses, chapters, definitions, flashcards, years, profile)
  }, [courses, chapters, definitions, flashcards, years, profile])

  const { libraryEntryRepository } = container
  useEffect(() => {
    if (!entries) return undefined
    const timer = setTimeout(
      () => void libraryEntryRepository.replaceEntries(userId, entries),
      LIBRARY_SYNC_DELAY_MILLIS,
    )
    return () => clearTimeout(timer)
  }, [entries, libraryEntryRepository, userId])

  return null
}
