import { TextField } from '../../../../shared/components/TextField'
import type { UsernameError } from '../../domain/entities/UsernameError'
import styles from './ProfileFields.module.css'
import { USERNAME_HELP, usernameErrorMessage } from './usernameErrorMessages'

interface ProfileFieldsProps {
  readonly username: string
  readonly usernameError: UsernameError | null
  readonly onUsernameChange: (username: string) => void
  readonly school: string
  readonly promo: string
  readonly schoolSuggestions: readonly string[]
  readonly onSchoolChange: (school: string) => void
  readonly onPromoChange: (promo: string) => void
}

// Username, school and class year, in the profile step after a sign up and
// later in the settings. The schools already known appear under the field
// while the user types.
export function ProfileFields({
  username,
  usernameError,
  onUsernameChange,
  school,
  promo,
  schoolSuggestions,
  onSchoolChange,
  onPromoChange,
}: ProfileFieldsProps) {
  return (
    <>
      <TextField
        label="Nom d’utilisateur"
        value={username}
        onChange={onUsernameChange}
        autoComplete="username"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        isError={usernameError !== null}
        supportingText={usernameError ? usernameErrorMessage(usernameError) : USERNAME_HELP}
      />
      <TextField
        label="École"
        value={school}
        onChange={onSchoolChange}
        autoComplete="organization"
      />
      {schoolSuggestions.length > 0 && (
        <ul className={styles.suggestions} aria-label="Écoles suggérées">
          {schoolSuggestions.map((suggestion) => (
            <li key={suggestion}>
              <button
                type="button"
                className={styles.suggestion}
                onClick={() => onSchoolChange(suggestion)}
              >
                {suggestion}
              </button>
            </li>
          ))}
        </ul>
      )}
      <TextField label="Promo" value={promo} onChange={onPromoChange} />
    </>
  )
}
