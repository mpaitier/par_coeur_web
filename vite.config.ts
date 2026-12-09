import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react()],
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
  },
})
