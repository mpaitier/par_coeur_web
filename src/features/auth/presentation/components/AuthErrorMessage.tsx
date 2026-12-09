import type { AuthError } from '../../domain/entities/AuthError'
import styles from '../../../../shared/components/FormCard.module.css'
import { authErrorMessage } from './authErrorMessages'

export function AuthErrorMessage({ error }: { readonly error: AuthError | null }) {
  const message = authErrorMessage(error)
  if (!message) return null
  return (
    <p role="alert" className={styles.error}>
      {message}
    </p>
  )
}
