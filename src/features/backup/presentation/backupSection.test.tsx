import { screen } from '@testing-library/react'
import { testChapter, testCourse, testDefinitionText, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp } from '../../../test/renderApp'

// The files given to the browser to download
function captureDownloads() {
  const files: Blob[] = []
  const names: string[] = []
  URL.createObjectURL = (file: Blob | MediaSource) => {
    files.push(file as Blob)
    return 'blob:test'
  }
  URL.revokeObjectURL = () => undefined
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    names.push(this.download)
  })
  return { files, names }
}

test('the account is exported as a JSON downloaded by the browser', async () => {
  const downloads = captureDownloads()
  const { user } = renderApp({
    user: testUser(),
    path: '/settings?tab=account',
    years: [testYear()],
    courses: [testCourse()],
    chapters: [testChapter()],
    definitions: [testDefinitionText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Exporter en JSON' }))
  expect(
    await screen.findByText('Sauvegarde prête, enregistrée dans tes téléchargements.'),
  ).toBeInTheDocument()
  expect(downloads.names).toEqual([expect.stringMatching(/^par-coeur-\d{4}-\d{2}-\d{2}\.json$/)])
  const json = JSON.parse(await downloads.files[0]!.text()) as {
    app: string
    profile: { username: string }
    courses: { name: string }[]
    definitions: { term: string }[]
  }
  expect(json.app).toBe('par-coeur')
  expect(json.profile.username).toBe('Marie')
  expect(json.courses.map((it) => it.name)).toEqual(['Électronique'])
  expect(json.definitions.map((it) => it.term)).toEqual(['Diode'])
})

test('the ZIP is named like the app, with a folder per year and period', async () => {
  const downloads = captureDownloads()
  const { user } = renderApp({
    user: testUser(),
    path: '/settings?tab=account',
    years: [testYear()],
    courses: [testCourse()],
    chapters: [testChapter()],
    definitions: [testDefinitionText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Exporter en ZIP' }))
  await screen.findByText('Sauvegarde prête, enregistrée dans tes téléchargements.')
  expect(downloads.names[0]).toMatch(/\.zip$/)
  const { unzipSync } = await import('fflate')
  const files = unzipSync(new Uint8Array(await downloads.files[0]!.arrayBuffer()))
  expect(Object.keys(files)).toEqual([
    'par-coeur.json',
    'L1 · S1/Électronique/01 - Diodes - définitions.md',
  ])
})
