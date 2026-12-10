import { StrictMode, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import './core/theme/theme.css'
import { App } from './App'
import { readFirebaseConfig } from './core/firebase/firebaseConfig'

const element = document.getElementById('root')
if (!element) throw new Error('The #root element is missing from index.html')
const root = createRoot(element)
const show = (content: ReactNode) => root.render(<StrictMode>{content}</StrictMode>)

// A build without its Firebase settings cannot start: a message says so,
// instead of a blank page. Firebase is loaded only once the settings are
// known to be there, since it reads them as soon as it is imported.
try {
  readFirebaseConfig(import.meta.env)
  void import('./core/di/firebaseContainer').then(({ createFirebaseContainer }) =>
    show(<App container={createFirebaseContainer()} />),
  )
} catch (error) {
  console.error(error)
  show(
    <main style={{ maxWidth: 560, margin: '64px auto', padding: 24, textAlign: 'center' }}>
      <h1>Par cœur</h1>
      <p>Le site n’a pas pu démarrer : sa configuration Firebase est incomplète.</p>
    </main>,
  )
}
