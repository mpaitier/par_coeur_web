import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { ImageInput } from '../../../image/domain/entities/ElementImage'
import {
  useImageEditing,
  type SaveOutcome,
} from '../../../image/presentation/viewmodels/useImageEditing'
import type { Definition } from '../../domain/entities/Definition'
import {
  DeleteDefinitionUseCase,
  UpdateDefinitionUseCase,
} from '../../domain/usecases/DefinitionUseCases'
import { ResetLearningUseCase } from '../../../learning/domain/usecases/ResetLearningUseCase'

export type DefinitionDetailUiState =
  | { readonly status: 'LOADING' }
  // Deleted, here or on another device
  | { readonly status: 'NOT_FOUND' }
  | { readonly status: 'READY'; readonly definition: Definition }

// Same as DefinitionDetailViewModel on Android
export function useDefinitionDetailViewModel(userId: string, definitionId: string) {
  const { definitionRepository, libraryEntryRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      reset: new ResetLearningUseCase(definitionRepository),
      update: new UpdateDefinitionUseCase(definitionRepository),
      delete: new DeleteDefinitionUseCase(definitionRepository, libraryEntryRepository),
    }),
    [definitionRepository, libraryEntryRepository],
  )
  const [definitions, setDefinitions] = useState<readonly Definition[] | null>(null)
  const images = useImageEditing(userId)

  useEffect(
    () => definitionRepository.observeDefinitions(userId, setDefinitions),
    [definitionRepository, userId],
  )

  const state = useMemo((): DefinitionDetailUiState => {
    if (definitions === null) return { status: 'LOADING' }
    const definition = definitions.find((it) => it.id === definitionId)
    return definition ? { status: 'READY', definition } : { status: 'NOT_FOUND' }
  }, [definitions, definitionId])

  return {
    state,
    imageQuota: images.quota,
    // Sends the new images, saves the definition, then deletes the files of
    // the removed images. Nothing is saved when the images fail.
    update: async (
      term: string,
      content: string,
      inputs: readonly ImageInput[],
    ): Promise<SaveOutcome> => {
      if (term.trim() === '' || content.trim() === '') return { status: 'INVALID' }
      const before = definitions?.find((it) => it.id === definitionId)?.images ?? []
      const prepared = await images.prepare(before, inputs)
      if (!prepared.ok) return { status: 'FAILED', error: prepared.error }
      const saved = await actions.update.execute(
        userId,
        definitionId,
        term,
        content,
        prepared.images,
      )
      if (!saved) return { status: 'INVALID' }
      void images.release(before, prepared.images)
      return { status: 'SAVED', label: term.trim() }
    },
    // Back to the first level, with an empty history
    resetLearning: () => actions.reset.definition(userId, definitionId),
    delete: () => actions.delete.execute(userId, definitionId),
  }
}
