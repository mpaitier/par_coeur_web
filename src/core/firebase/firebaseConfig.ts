import type { FirebaseOptions } from 'firebase/app'

// Read from .env.local (see .env.example). Vite only exposes the variables
// that start with VITE_, and replaces them at build time.
type Env = Partial<Record<string, string | boolean | undefined>>

// Fails early with a clear message instead of a cryptic Firebase error later
export function readFirebaseConfig(env: Env): FirebaseOptions {
  const missing: string[] = []
  const text = (key: string) => {
    const raw = env[key]
    return typeof raw === 'string' && raw !== '' ? raw : undefined
  }
  const required = (key: string) => {
    const value = text(key)
    if (value === undefined) missing.push(key)
    return value ?? ''
  }

  const config: FirebaseOptions = {
    apiKey: required('VITE_FIREBASE_API_KEY'),
    authDomain: required('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: required('VITE_FIREBASE_PROJECT_ID'),
    appId: required('VITE_FIREBASE_APP_ID'),
  }
  if (missing.length > 0) {
    throw new Error(
      `Missing Firebase settings: ${missing.join(', ')}. Copy .env.example to .env.local and fill it in.`,
    )
  }

  const storageBucket = text('VITE_FIREBASE_STORAGE_BUCKET')
  const messagingSenderId = text('VITE_FIREBASE_MESSAGING_SENDER_ID')
  if (storageBucket) config.storageBucket = storageBucket
  if (messagingSenderId) config.messagingSenderId = messagingSenderId
  return config
}
