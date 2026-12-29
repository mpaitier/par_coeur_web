import { useMemo } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { ImageInput } from '../../../image/domain/entities/ElementImage'
import {
  useImageEditing,
  type SaveOutcome,
} from '../../../image/presentation/viewmodels/useImageEditing'
import type { Flashcard } from '../../domain/entities/Flashcard'
import { UpdateFlashcardUseCase } from '../../domain/usecases/FlashcardUseCases'
import type { FlashcardDraft } from './flashcardDraft'

// What EditFlashcardDialog needs, on the page of a flashcard and during its
// training
export function useFlashcardEditing(userId: string) {
  const { flashcardRepository } = useAppContainer()
  const updateFlashcard = useMemo(
    () => new UpdateFlashcardUseCase(flashcardRepository),
    [flashcardRepository],
  )
  const images = useImageEditing(userId)

  return {
    imageQuota: images.quota,
    // Sends the new images of the question, saves the flashcard, then deletes
    // the files of the removed images. Nothing is saved when the images fail.
    save: async (
      flashcard: Flashcard,
      draft: FlashcardDraft,
      inputs: readonly ImageInput[],
    ): Promise<SaveOutcome> => {
      const { question, answer } = draft
      if (question.trim() === '' || answer.trim() === '') return { status: 'INVALID' }
      const before = flashcard.images
      const prepared = await images.prepare(before, inputs)
      if (!prepared.ok) return { status: 'FAILED', error: prepared.error }
      const saved = await updateFlashcard.execute(
        userId,
        flashcard.id,
        question,
        answer,
        prepared.images,
        draft,
      )
      if (!saved) return { status: 'INVALID' }
      void images.release(before, prepared.images)
      return { status: 'SAVED', label: question.trim() }
    },
  }
}
