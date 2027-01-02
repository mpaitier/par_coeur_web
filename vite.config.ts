import { copyFileSync, readFileSync, renameSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import type { Plugin } from 'vite'
import { defineConfig } from 'vitest/config'

const { version } = JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string }

// The landing page is a static file at the root of the site, and every other
// address opens the app. The build names the page of the app app.html, where
// firebase.json sends these addresses, and puts the landing page in index.html.
function landingPage(): Plugin {
  const source = resolve('landing/index.html')
  let outDir = ''
  return {
    name: 'landing-page',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        if (request.url !== '/') return next()
        response.setHeader('Content-Type', 'text/html')
        response.end(readFileSync(source))
      })
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, _response, next) => {
        const path = (request.url ?? '/').split('?')[0] ?? '/'
        if (path !== '/' && !path.includes('.')) request.url = '/app.html'
        next()
      })
    },
    writeBundle() {
      renameSync(resolve(outDir, 'index.html'), resolve(outDir, 'app.html'))
      copyFileSync(source, resolve(outDir, 'index.html'))
    },
  }
}

export default defineConfig({
  plugins: [react(), landingPage()],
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
