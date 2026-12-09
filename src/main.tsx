import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './core/theme/theme.css'
import { App } from './App'
import { createFirebaseContainer } from './core/di/firebaseContainer'

const root = document.getElementById('root')
if (!root) throw new Error('The #root element is missing from index.html')

createRoot(root).render(
  <StrictMode>
    <App container={createFirebaseContainer()} />
  </StrictMode>,
)
