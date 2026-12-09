import { useEffect, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { EMPTY_PROFILE, type Profile } from '../../domain/entities/Profile'
import { ObserveProfileUseCase } from '../../domain/usecases/ObserveProfileUseCase'

// The profile of a user, kept up to date, for the screens that only show it
export function useProfile(userId: string): Profile {
  const { profileRepository } = useAppContainer()
  const [profile, setProfile] = useState(EMPTY_PROFILE)
  useEffect(
    () => new ObserveProfileUseCase(profileRepository).execute(userId, setProfile),
    [profileRepository, userId],
  )
  return profile
}
