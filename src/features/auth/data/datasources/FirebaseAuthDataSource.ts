import {
  createUserWithEmailAndPassword,
  deleteUser,
  EmailAuthProvider,
  GoogleAuthProvider,
  linkWithCredential,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  reload,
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
import type { Reauthentication } from '../../domain/entities/Reauthentication'
import type { UserModel } from '../models/UserModel'
import type { AuthDataSource } from './AuthDataSource'
import { toAuthError } from './firebaseAuthErrors'

export class FirebaseAuthDataSource implements AuthDataSource {
  readonly #auth: Auth
  // Firebase does not call onAuthStateChanged after a reload or a new
  // password: the listeners are told by hand then
  readonly #listeners = new Set<(user: UserModel | null) => void>()

  constructor(auth: Auth) {
    this.#auth = auth
  }

  // Firebase first restores the session saved in the browser, then calls
  // the listener: the app knows whether someone is signed in before showing
  // anything
  observeCurrentUser(listener: (user: UserModel | null) => void): () => void {
    this.#listeners.add(listener)
    const stop = onAuthStateChanged(this.#auth, (user) => listener(user ? toModel(user) : null))
    return () => {
      this.#listeners.delete(listener)
      stop()
    }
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

  refreshUser(): Promise<void> {
    return firebaseCall(async () => {
      await reload(this.#currentUser())
      this.#notify()
    })
  }

  sendEmailVerification(): Promise<void> {
    return firebaseCall(() => sendEmailVerification(this.#currentUser()))
  }

  linkPassword(password: string): Promise<void> {
    return firebaseCall(async () => {
      const user = this.#currentUser()
      await linkWithCredential(user, EmailAuthProvider.credential(user.email ?? '', password))
      this.#notify()
    })
  }

  reauthenticate(reauthentication: Reauthentication): Promise<void> {
    return firebaseCall(async () => {
      const user = this.#currentUser()
      if (reauthentication.kind === 'PASSWORD') {
        const credential = EmailAuthProvider.credential(user.email ?? '', reauthentication.password)
        await reauthenticateWithCredential(user, credential)
      } else {
        await reauthenticateWithPopup(user, new GoogleAuthProvider())
      }
    })
  }

  // onAuthStateChanged then reports the user as signed out
  deleteAccount(): Promise<void> {
    return firebaseCall(() => deleteUser(this.#currentUser()))
  }

  #currentUser(): FirebaseUser {
    const user = this.#auth.currentUser
    if (!user) throw new AuthException('UNKNOWN')
    return user
  }

  #notify() {
    const user = this.#auth.currentUser
    for (const listener of this.#listeners) listener(user ? toModel(user) : null)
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
