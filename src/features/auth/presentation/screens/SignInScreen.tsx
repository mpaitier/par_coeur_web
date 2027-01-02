import { Link } from 'react-router'
import { LANDING_PATH, Routes } from '../../../../navigation/routes'
import { Button } from '../../../../shared/components/Button'
import { TextField } from '../../../../shared/components/TextField'
import { AuthErrorMessage } from '../components/AuthErrorMessage'
import { FormCard, OrDivider } from '../../../../shared/components/FormCard'
import styles from '../../../../shared/components/FormCard.module.css'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { useSignInViewModel } from '../viewmodels/useSignInViewModel'

export function SignInScreen() {
  const { state, onEmailChange, onPasswordChange, signIn, signInWithGoogle, sendPasswordReset } =
    useSignInViewModel()

  return (
    <FormCard
      title="Par cœur"
      onSubmit={() => void signIn()}
      footer={
        <>
          <OrDivider />
          <GoogleSignInButton onClick={() => void signInWithGoogle()} disabled={state.isLoading} />
          <Link to={Routes.signUp} className={styles.link}>
            Pas encore de compte ? Créer un compte
          </Link>
          <a href={LANDING_PATH} className={styles.link}>
            C’est quoi, Par cœur ?
          </a>
        </>
      }
    >
      <TextField
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        value={state.email}
        onChange={onEmailChange}
      />
      <TextField
        label="Mot de passe"
        type="password"
        autoComplete="current-password"
        value={state.password}
        onChange={onPasswordChange}
      />
      <AuthErrorMessage error={state.error} />
      {state.resetEmailSentTo && (
        <p className={styles.info} role="status">
          E-mail de réinitialisation envoyé à {state.resetEmailSentTo}
        </p>
      )}
      <Button type="submit" fullWidth disabled={state.isLoading}>
        Se connecter
      </Button>
      <Button variant="text" onClick={() => void sendPasswordReset()} disabled={state.isLoading}>
        Mot de passe oublié ?
      </Button>
    </FormCard>
  )
}
