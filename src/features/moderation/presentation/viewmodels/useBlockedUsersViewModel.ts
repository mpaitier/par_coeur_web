import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { BlockedUser } from '../../domain/entities/BlockedUser'
import {
  ObserveBlockedUsersUseCase,
  UnblockAuthorUseCase,
} from '../../domain/usecases/BlockUseCases'

// The authors blocked by the user, like BlockedUsersViewModel.kt
export function useBlockedUsersViewModel(userId: string) {
  const { blockRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      observe: new ObserveBlockedUsersUseCase(blockRepository),
      unblock: new UnblockAuthorUseCase(blockRepository),
    }),
    [blockRepository],
  )
  const [blockedUsers, setBlockedUsers] = useState<readonly BlockedUser[]>([])

  useEffect(() => actions.observe.execute(userId, setBlockedUsers), [actions, userId])

  return {
    blockedUsers,
    unblock: (authorId: string) => void actions.unblock.execute(userId, authorId),
  }
}
