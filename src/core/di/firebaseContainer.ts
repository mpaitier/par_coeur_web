import { FirebaseAuthDataSource } from '../../features/auth/data/datasources/FirebaseAuthDataSource'
import { AuthRepositoryImpl } from '../../features/auth/data/repositories/AuthRepositoryImpl'
import { auth } from '../firebase/firebase'
import type { AppContainer } from './AppContainer'

// The real container, only imported by main.tsx: importing it starts Firebase
export function createFirebaseContainer(): AppContainer {
  return {
    authRepository: new AuthRepositoryImpl(new FirebaseAuthDataSource(auth)),
  }
}
