import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { Definition } from '../../domain/entities/Definition'
import {
  DeleteDefinitionUseCase,
  UpdateDefinitionUseCase,
} from '../../domain/usecases/DefinitionUseCases'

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
      update: new UpdateDefinitionUseCase(definitionRepository),
      delete: new DeleteDefinitionUseCase(definitionRepository, libraryEntryRepository),
    }),
    [definitionRepository, libraryEntryRepository],
  )
  const [definitions, setDefinitions] = useState<readonly Definition[] | null>(null)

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
    // false when the term or the content is blank
    update: (term: string, content: string) =>
      actions.update.execute(userId, definitionId, term, content),
    delete: () => actions.delete.execute(userId, definitionId),
  }
}
