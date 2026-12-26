import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Definition } from '../../../definition/domain/entities/Definition'
import type { Flashcard } from '../../../flashcard/domain/entities/Flashcard'
import type { ElementImage, ImageError, ImageInput } from '../../domain/entities/ElementImage'
import { countStored, type ImageQuota } from '../../domain/entities/ImageQuota'
import {
  GetImageQuotaUseCase,
  PrepareImagesUseCase,
  ReleaseImagesUseCase,
} from '../../domain/usecases/ImageUseCases'

// What saving an element gave: saved (label is the term or the question shown
// under the form), refused because a text is blank, or failed with the images
export type SaveOutcome =
  | { readonly status: 'SAVED'; readonly label: string }
  | { readonly status: 'INVALID' }
  | { readonly status: 'FAILED'; readonly error: ImageError }

// The images of the editors: what the user can still add, for the limits, and the two steps around the save (send the new files first, delete
// the removed ones after)
export function useImageEditing(userId: string) {
  const { imageRepository, imageUsageRepository, definitionRepository, flashcardRepository } =
    useAppContainer()
  const actions = useMemo(
    () => ({
      prepare: new PrepareImagesUseCase(
        imageRepository,
        imageUsageRepository,
        new GetImageQuotaUseCase(definitionRepository, flashcardRepository, imageUsageRepository),
      ),
      release: new ReleaseImagesUseCase(imageRepository),
    }),
    [imageRepository, imageUsageRepository, definitionRepository, flashcardRepository],
  )
  const [definitions, setDefinitions] = useState<readonly Definition[]>([])
  const [flashcards, setFlashcards] = useState<readonly Flashcard[]>([])
  const [sentThisWeek, setSentThisWeek] = useState(0)

  useEffect(
    () => definitionRepository.observeDefinitions(userId, setDefinitions),
    [definitionRepository, userId],
  )
  useEffect(
    () => flashcardRepository.observeFlashcards(userId, setFlashcards),
    [flashcardRepository, userId],
  )
  useEffect(
    () => imageUsageRepository.observeSentThisWeek(userId, setSentThisWeek),
    [imageUsageRepository, userId],
  )
  const quota: ImageQuota = { sentThisWeek, stored: countStored([...definitions, ...flashcards]) }

  return {
    quota,
    prepare: (original: readonly ElementImage[], inputs: readonly ImageInput[]) =>
      actions.prepare.execute(userId, original, inputs),
    release: (before: readonly ElementImage[], after: readonly ElementImage[]) =>
      actions.release.execute(before, after),
  }
}
