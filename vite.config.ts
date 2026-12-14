import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

const { version } = JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string }

export default defineConfig({
  plugins: [react()],
  // Shown in the help tab and sent with each feedback
  define: { PAR_COEUR_VERSION: JSON.stringify(version) },
  build: {
    // Firestore with its offline cache weighs about 620 kB on its own
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Firebase and React in their own files: they change less often than
        // the app, so the browser keeps them in cache between deployments
        codeSplitting: {
          groups: [
            { name: 'firebase', test: /node_modules[\\/]@?firebase/ },
            {
              name: 'react',
              test: /node_modules[\\/](react|react-dom|react-router|scheduler)[\\/]/,
            },
          ],
        },
      },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    // Each test starts from fresh mocks
    restoreMocks: true,
    // The screen tests click through several pages: 5 s is too short on a
    // slower computer, or when every test file runs at the same time
    testTimeout: 20_000,
    // One jsdom per worker instead of one per test file, each file still in
    // its own context: much faster on Windows, where creating jsdom is slow
    pool: 'vmThreads',
  },
})
