import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Flashcard } from '../../domain/entities/Flashcard'
import {
  DeleteFlashcardUseCase,
  UpdateFlashcardUseCase,
} from '../../domain/usecases/FlashcardUseCases'

export type FlashcardDetailUiState =
  | { readonly status: 'LOADING' }
  | { readonly status: 'NOT_FOUND' }
  | { readonly status: 'READY'; readonly flashcard: Flashcard }

// Same as FlashcardDetailViewModel on Android
export function useFlashcardDetailViewModel(userId: string, flashcardId: string) {
  const { flashcardRepository, libraryEntryRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      update: new UpdateFlashcardUseCase(flashcardRepository),
      delete: new DeleteFlashcardUseCase(flashcardRepository, libraryEntryRepository),
    }),
    [flashcardRepository, libraryEntryRepository],
  )
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)

  useEffect(
    () => flashcardRepository.observeFlashcards(userId, setFlashcards),
    [flashcardRepository, userId],
  )

  const state = useMemo((): FlashcardDetailUiState => {
    if (flashcards === null) return { status: 'LOADING' }
    const flashcard = flashcards.find((it) => it.id === flashcardId)
    return flashcard ? { status: 'READY', flashcard } : { status: 'NOT_FOUND' }
  }, [flashcards, flashcardId])

  return {
    state,
    update: (question: string, answer: string) =>
      actions.update.execute(userId, flashcardId, question, answer),
    delete: () => actions.delete.execute(userId, flashcardId),
  }
}
