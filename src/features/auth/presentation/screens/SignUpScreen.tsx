import { Link } from 'react-router'
import { Routes } from '../../../../navigation/routes'
import { Button } from '../../../../shared/components/Button'
import { TextField } from '../../../../shared/components/TextField'
import { MIN_PASSWORD_LENGTH } from '../../domain/usecases/authValidation'
import { AuthErrorMessage } from '../components/AuthErrorMessage'
import { FormCard, OrDivider } from '../../../../shared/components/FormCard'
import styles from '../../../../shared/components/FormCard.module.css'
import { GoogleSignInButton } from '../components/GoogleSignInButton'
import { useSignUpViewModel } from '../viewmodels/useSignUpViewModel'

export function SignUpScreen() {
  const { state, onEmailChange, onPasswordChange, onConfirmationChange, signUp, signInWithGoogle } =
    useSignUpViewModel()

  return (
    <FormCard
      title="Créer un compte"
      onSubmit={() => void signUp()}
      footer={
        <>
          <OrDivider />
          <GoogleSignInButton onClick={() => void signInWithGoogle()} disabled={state.isLoading} />
          <Link to={Routes.signIn} className={styles.link}>
            Déjà un compte ? Se connecter
          </Link>
        </>
      }
    >
      <TextField
        label="Adresse e-mail"
        type="email"
        autoComplete="email"
        value={state.email}
        onChange={onEmailChange}
        supportingText="Un e-mail de vérification sera envoyé à cette adresse."
      />
      <TextField
        label="Mot de passe"
        type="password"
        autoComplete="new-password"
        value={state.password}
        onChange={onPasswordChange}
        supportingText={`Au moins ${MIN_PASSWORD_LENGTH} caractères`}
      />
      <TextField
        label="Confirmer le mot de passe"
        type="password"
        autoComplete="new-password"
        value={state.confirmation}
        onChange={onConfirmationChange}
        isError={state.passwordsMismatch}
        supportingText={
          state.passwordsMismatch ? 'Les mots de passe ne correspondent pas' : undefined
        }
      />
      <AuthErrorMessage error={state.error} />
      <Button type="submit" fullWidth disabled={state.isLoading}>
        Créer mon compte
      </Button>
    </FormCard>
  )
}
