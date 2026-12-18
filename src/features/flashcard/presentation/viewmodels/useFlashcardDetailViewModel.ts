import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { ImageInput } from '../../../image/domain/entities/ElementImage'
import {
  useImageEditing,
  type SaveOutcome,
} from '../../../image/presentation/viewmodels/useImageEditing'
import type { Flashcard } from '../../domain/entities/Flashcard'
import type { FlashcardDraft } from './flashcardDraft'
import {
  DeleteFlashcardUseCase,
  flashcardNeighbors,
  UpdateFlashcardUseCase,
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
      update: new UpdateFlashcardUseCase(flashcardRepository),
      delete: new DeleteFlashcardUseCase(flashcardRepository, libraryEntryRepository),
    }),
    [flashcardRepository, libraryEntryRepository],
  )
  const [flashcards, setFlashcards] = useState<readonly Flashcard[] | null>(null)
  const images = useImageEditing(userId)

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
    uploadedImageCount: images.uploadedCount,
    // Sends the new images of the question, saves the flashcard, then deletes
    // the files of the removed images. Nothing is saved when the images fail.
    update: async (draft: FlashcardDraft, inputs: readonly ImageInput[]): Promise<SaveOutcome> => {
      const { question, answer } = draft
      if (question.trim() === '' || answer.trim() === '') return { status: 'INVALID' }
      const before = flashcards?.find((it) => it.id === flashcardId)?.images ?? []
      const prepared = await images.prepare(before, inputs)
      if (!prepared.ok) return { status: 'FAILED', error: prepared.error }
      const saved = await actions.update.execute(
        userId,
        flashcardId,
        question,
        answer,
        prepared.images,
        draft,
      )
      if (!saved) return { status: 'INVALID' }
      void images.release(before, prepared.images)
      return { status: 'SAVED', label: question.trim() }
    },
    delete: () => actions.delete.execute(userId, flashcardId),
  }
}
