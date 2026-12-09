// Adds the DOM matchers (toBeInTheDocument...) to expect
import '@testing-library/jest-dom/vitest'

// Last place and recent colors live in localStorage: each test starts empty
afterEach(() => localStorage.clear())
