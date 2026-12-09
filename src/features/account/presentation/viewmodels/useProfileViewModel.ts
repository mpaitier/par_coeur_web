import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { EMPTY_PROFILE, type Profile } from '../../domain/entities/Profile'
import type { UsernameError } from '../../domain/entities/UsernameError'
import { ClaimUsernameUseCase } from '../../domain/usecases/ClaimUsernameUseCase'
import { ObserveProfileUseCase } from '../../domain/usecases/ObserveProfileUseCase'
import { SaveProfileUseCase } from '../../domain/usecases/SaveProfileUseCase'
import { SuggestSchoolsUseCase } from '../../domain/usecases/SuggestSchoolsUseCase'
import { validateUsername } from '../../domain/usecases/usernameRules'

export interface ProfileFieldsState {
  readonly username: string
  readonly school: string
  readonly promo: string
  // Last profile received from the server
  readonly saved: Profile
  // Why the last save refused the username
  readonly usernameError: UsernameError | null
  readonly isSaving: boolean
}

const INITIAL_STATE: ProfileFieldsState = {
  ...EMPTY_PROFILE,
  saved: EMPTY_PROFILE,
  usernameError: null,
  isSaving: false,
}

const hasChanges = (state: ProfileFieldsState): boolean =>
  state.username.trim() !== state.saved.username ||
  state.school.trim() !== state.saved.school ||
  state.promo.trim() !== state.saved.promo

// Same behaviour as ProfileViewModel on Android, for the profile step and
// later for the settings
export function useProfileViewModel(userId: string) {
  const { profileRepository, schoolRepository } = useAppContainer()
  const actions = useMemo(
    () => ({
      observeProfile: new ObserveProfileUseCase(profileRepository),
      saveProfile: new SaveProfileUseCase(profileRepository, schoolRepository),
      claimUsername: new ClaimUsernameUseCase(profileRepository),
      suggestSchools: new SuggestSchoolsUseCase(),
    }),
    [profileRepository, schoolRepository],
  )
  const [state, setState] = useState(INITIAL_STATE)
  const [schools, setSchools] = useState<readonly string[]>([])
  const busy = useRef(false)

  useEffect(
    () =>
      actions.observeProfile.execute(userId, (profile) =>
        setState((current) =>
          // Keeps what the user is typing; fills the fields otherwise
          hasChanges(current)
            ? { ...current, saved: profile }
            : { ...current, ...profile, saved: profile },
        ),
      ),
    [actions, userId],
  )

  useEffect(() => schoolRepository.observeSchools(setSchools), [schoolRepository])

  const schoolSuggestions = useMemo(
    () => actions.suggestSchools.execute(schools, state.school),
    [actions, schools, state.school],
  )

  // The school and the promo are saved first: in the profile step, the
  // router leaves the screen as soon as the username is reserved
  const save = async () => {
    if (busy.current) return
    const current = state
    const username = current.username.trim()
    const invalid = validateUsername(username)
    if (invalid) {
      setState((s) => ({ ...s, usernameError: invalid }))
      return
    }
    busy.current = true
    setState((s) => ({ ...s, isSaving: true, usernameError: null }))
    const studiesChanged =
      current.school.trim() !== current.saved.school || current.promo.trim() !== current.saved.promo
    if (studiesChanged) actions.saveProfile.execute(userId, current.school, current.promo)
    const result =
      username !== current.saved.username
        ? await actions.claimUsername.execute(userId, username)
        : null
    busy.current = false
    setState((s) => ({
      ...s,
      isSaving: false,
      usernameError: result && !result.ok ? result.error : null,
    }))
  }

  return {
    state,
    schoolSuggestions,
    hasChanges: hasChanges(state),
    // A username is always required, even when only the school changes
    canSave: state.username.trim() !== '' && !state.isSaving,
    onUsernameChange: (username: string) =>
      setState((s) => ({ ...s, username, usernameError: null })),
    onSchoolChange: (school: string) => setState((s) => ({ ...s, school })),
    onPromoChange: (promo: string) => setState((s) => ({ ...s, promo })),
    save,
  }
}
