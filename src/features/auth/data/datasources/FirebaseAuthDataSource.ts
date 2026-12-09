import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type Auth,
  type User as FirebaseUser,
} from 'firebase/auth'
import { AuthException } from '../../domain/entities/AuthError'
import type { UserModel } from '../models/UserModel'
import type { AuthDataSource } from './AuthDataSource'
import { toAuthError } from './firebaseAuthErrors'

export class FirebaseAuthDataSource implements AuthDataSource {
  readonly #auth: Auth

  constructor(auth: Auth) {
    this.#auth = auth
  }

  // Firebase first restores the session saved in the browser, then calls
  // the listener: the app knows whether someone is signed in before showing
  // anything
  observeCurrentUser(listener: (user: UserModel | null) => void): () => void {
    return onAuthStateChanged(this.#auth, (user) => listener(user ? toModel(user) : null))
  }

  signInWithEmail(email: string, password: string): Promise<UserModel> {
    return firebaseCall(async () => {
      const credential = await signInWithEmailAndPassword(this.#auth, email, password)
      return toModel(credential.user)
    })
  }

  signUpWithEmail(email: string, password: string): Promise<UserModel> {
    return firebaseCall(async () => {
      const credential = await createUserWithEmailAndPassword(this.#auth, email, password)
      // Until the address is verified, a sign in with Google on the same
      // address would replace the password
      await sendEmailVerification(credential.user)
      return toModel(credential.user)
    })
  }

  // A popup rather than a redirect: the page and what was typed stay put
  signInWithGoogle(): Promise<UserModel> {
    return firebaseCall(async () => {
      const provider = new GoogleAuthProvider()
      provider.setCustomParameters({ prompt: 'select_account' })
      const credential = await signInWithPopup(this.#auth, provider)
      return toModel(credential.user)
    })
  }

  sendPasswordReset(email: string): Promise<void> {
    return firebaseCall(() => sendPasswordResetEmail(this.#auth, email))
  }

  signOut(): Promise<void> {
    return signOut(this.#auth)
  }
}

function toModel(user: FirebaseUser): UserModel {
  return {
    id: user.uid,
    email: user.email,
    isEmailVerified: user.emailVerified,
    providerIds: user.providerData.map((info) => info.providerId),
  }
}

// Runs a Firebase call and turns its errors into the errors of the domain
async function firebaseCall<T>(block: () => Promise<T>): Promise<T> {
  try {
    return await block()
  } catch (error) {
    throw new AuthException(toAuthError(error), { cause: error })
  }
}
