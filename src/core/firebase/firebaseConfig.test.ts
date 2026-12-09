import { readFirebaseConfig } from './firebaseConfig'

const complete = {
  VITE_FIREBASE_API_KEY: 'key',
  VITE_FIREBASE_AUTH_DOMAIN: 'demo.firebaseapp.com',
  VITE_FIREBASE_PROJECT_ID: 'demo',
  VITE_FIREBASE_APP_ID: '1:123:web:abc',
}

test('builds the options from the environment', () => {
  expect(readFirebaseConfig(complete)).toEqual({
    apiKey: 'key',
    authDomain: 'demo.firebaseapp.com',
    projectId: 'demo',
    appId: '1:123:web:abc',
  })
})

test('keeps the optional settings when they are set', () => {
  const config = readFirebaseConfig({
    ...complete,
    VITE_FIREBASE_STORAGE_BUCKET: 'demo.appspot.com',
    VITE_FIREBASE_MESSAGING_SENDER_ID: '123',
  })
  expect(config.storageBucket).toBe('demo.appspot.com')
  expect(config.messagingSenderId).toBe('123')
})

test('names the missing settings', () => {
  expect(() => readFirebaseConfig({ ...complete, VITE_FIREBASE_API_KEY: '' })).toThrow(
    /VITE_FIREBASE_API_KEY/,
  )
})
