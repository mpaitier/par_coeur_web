import { render, screen } from '@testing-library/react'
import { App } from './App'

test('shows the name of the app', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: 'Par cœur' })).toBeInTheDocument()
})
