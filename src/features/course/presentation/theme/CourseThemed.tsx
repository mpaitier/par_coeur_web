import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { useParams, useSearchParams } from 'react-router'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { courseColorScheme } from '../../../../core/theme/courseColorScheme'
import { useTheme } from '../../../../core/theme/theme'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import type { Chapter } from '../../../chapter/domain/entities/Chapter'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { Course } from '../../domain/entities/Course'
import { courseColorOf, type CourseColorSource } from '../../domain/usecases/courseColorOf'

// Where the screen finds what it shows: a parameter of its path, or the
// current item of a series (?ids=a,b&i=1)
export type CourseThemeTarget =
  'course' | 'chapter' | 'definition' | 'flashcard' | 'exercise' | 'flashcardTraining'

function useSource(target: CourseThemeTarget): CourseColorSource {
  const params = useParams()
  const [search] = useSearchParams()
  const current = () => {
    const ids = (search.get('ids') ?? '').split(',')
    return ids[Number(search.get('i') ?? 0)] ?? ''
  }
  switch (target) {
    case 'course':
      return { kind: 'course', id: params.courseId ?? '' }
    case 'chapter':
      return { kind: 'chapter', id: params.chapterId ?? '' }
    case 'definition':
      return { kind: 'definition', id: params.definitionId ?? '' }
    case 'flashcard':
      return { kind: 'flashcard', id: params.flashcardId ?? '' }
    case 'exercise':
      return { kind: 'definition', id: current() }
    case 'flashcardTraining':
      return { kind: 'flashcard', id: current() }
  }
}

// Shows a screen in the colors of its course, and the site colors until the
// course is known. Light or dark follows the site theme. Like CourseThemed.kt;
// the variables of theme.css are replaced on the html element, so the
// dialogs, drawn outside the screen, take the colors too.
export function CourseThemed({
  target,
  children,
}: {
  readonly target: CourseThemeTarget
  readonly children: ReactNode
}) {
  const user = useCurrentUser()
  const { courseRepository, chapterRepository, definitionRepository, flashcardRepository } =
    useAppContainer()
  const { isDark } = useTheme()
  const source = useSource(target)
  const [courses, setCourses] = useState<readonly Course[]>([])
  const [chapters, setChapters] = useState<readonly Chapter[]>([])
  const [definitions, setDefinitions] = useState<readonly Definition[]>([])
  const [flashcards, setFlashcards] = useState<readonly Flashcard[]>([])
  const kind = source.kind

  useEffect(() => courseRepository.observeCourses(user.id, setCourses), [courseRepository, user.id])
  useEffect(
    () => (kind === 'course' ? undefined : chapterRepository.observeChapters(user.id, setChapters)),
    [chapterRepository, user.id, kind],
  )
  useEffect(
    () =>
      kind === 'definition'
        ? definitionRepository.observeDefinitions(user.id, setDefinitions)
        : undefined,
    [definitionRepository, user.id, kind],
  )
  useEffect(
    () =>
      kind === 'flashcard'
        ? flashcardRepository.observeFlashcards(user.id, setFlashcards)
        : undefined,
    [flashcardRepository, user.id, kind],
  )

  const color = courseColorOf(source, courses, chapters, definitions, flashcards)
  useLayoutEffect(() => {
    if (color === undefined) return undefined
    const style = document.documentElement.style
    const variables = courseColorScheme(color, isDark)
    for (const [name, value] of Object.entries(variables)) style.setProperty(name, value)
    return () => {
      for (const name of Object.keys(variables)) style.removeProperty(name)
    }
  }, [color, isDark])

  return children
}
