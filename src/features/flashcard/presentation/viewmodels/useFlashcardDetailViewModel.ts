import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { ImageInput } from '../../../image/domain/entities/ElementImage'
import type { SaveOutcome } from '../../../image/presentation/viewmodels/useImageEditing'
import type { Flashcard } from '../../domain/entities/Flashcard'
import type { FlashcardDraft } from './flashcardDraft'
import { useFlashcardEditing } from './useFlashcardEditing'
import {
  DeleteFlashcardUseCase,
  flashcardNeighbors,
  type FlashcardNeighbors,
} from '../../domain/usecases/FlashcardUseCases'

// neighbors places the flashcard among those of its chapter, for the arrows
export type FlashcardDetailUiState =
  | { readonly status: 'LOADING' }
  | { readonly status: 'NOT_FOUND' }
  | {
      readonly status: 'READY'
      readonly flashcard: Flashcard
      readonly neighbors: FlashcardNeighbors | null
    }

// Same as FlashcardDetailViewModel on Android
export function useFlashcardDetailViewModel(userId: string, flashcardId: string) {
  const { flashcardRepository, libraryEntryRepository, settingsRepository } = useAppContainer()
  // The order of the chapter list, read once like the list does
  const [sort] = useState(() => settingsRepository.getFlashcardSort())
  const actions = useMemo(
    () => ({
      delete: new DeleteFlashcardUseCase(flashcardRepository, libraryEntryRepository),
    }),
    [flashcardRepository, libraryEntryRepository],
  )
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)
  const editing = useFlashcardEditing(userId)

  useEffect(
    () => flashcardRepository.observeFlashcards(userId, setFlashcards),
    [flashcardRepository, userId],
  )

  const state = useMemo((): FlashcardDetailUiState => {
    if (flashcards === null) return { status: 'LOADING' }
    const flashcard = flashcards.find((it) => it.id === flashcardId)
    return flashcard
      ? {
          status: 'READY',
          flashcard,
          neighbors: flashcardNeighbors(flashcards, flashcardId, sort),
        }
      : { status: 'NOT_FOUND' }
  }, [flashcards, flashcardId, sort])

  return {
    state,
    imageQuota: editing.imageQuota,
    update: async (draft: FlashcardDraft, inputs: readonly ImageInput[]): Promise<SaveOutcome> =>
      state.status === 'READY'
        ? editing.save(state.flashcard, draft, inputs)
        : { status: 'INVALID' },
    delete: () => actions.delete.execute(userId, flashcardId),
  }
}
