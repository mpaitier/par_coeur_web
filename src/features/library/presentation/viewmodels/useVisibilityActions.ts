import { useMemo } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { IconName } from '../../../../shared/components/icons'
import {
  SetChapterVisibilityUseCase,
  SetCourseVisibilityUseCase,
  SetDefinitionVisibilityUseCase,
  SetFlashcardVisibilityUseCase,
} from '../../domain/usecases/VisibilityUseCases'

// "Rendre public" / "Rendre privé" of the menus
export const visibilityActionLabel = (isPublic: boolean): string =>
  isPublic ? 'Rendre privé' : 'Rendre public'

// The icon of that action: the lock to make private, the globe to share
export const visibilityActionIcon = (isPublic: boolean): IconName => (isPublic ? 'lock' : 'public')

// Puts an item in the library or takes it out. The library entries follow
// through LibrarySync.
export function useVisibilityActions(userId: string) {
  const container = useAppContainer()
  const actions = useMemo(
    () => ({
      course: new SetCourseVisibilityUseCase(container),
      chapter: new SetChapterVisibilityUseCase(container),
      definition: new SetDefinitionVisibilityUseCase(container),
      flashcard: new SetFlashcardVisibilityUseCase(container),
    }),
    [container],
  )
  return {
    setCourse: (id: string, isPublic: boolean) => void actions.course.execute(userId, id, isPublic),
    setChapter: (id: string, isPublic: boolean) =>
      void actions.chapter.execute(userId, id, isPublic),
    setDefinition: (id: string, isPublic: boolean) =>
      void actions.definition.execute(userId, id, isPublic),
    setFlashcard: (id: string, isPublic: boolean) =>
      void actions.flashcard.execute(userId, id, isPublic),
  }
}
