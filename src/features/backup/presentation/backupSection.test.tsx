import { screen, within } from '@testing-library/react'
import { testChapter, testCourse, testDefinitionText, testYear } from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID } from '../../../test/renderApp'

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

test('a backup of the app is imported next to the existing courses after a confirmation', async () => {
  const { user, courseRepository, definitionRepository } = renderApp({
    user: testUser(),
    path: '/settings?tab=account',
    courses: [testCourse({ id: 'existing', name: 'Déjà là' })],
  })
  // A file exported by the app, reduced to what matters here
  const file = new File(
    [
      JSON.stringify({
        app: 'par-coeur',
        version: 1,
        courses: [{ id: 'c1', name: 'Maths', isPublic: true }],
        chapters: [{ id: 'h1', courseId: 'c1', title: 'Limites' }],
        definitions: [
          {
            id: 'd1',
            chapterId: 'h1',
            term: 'Limite',
            content: 'Valeur approchée',
            level: 'LEVEL_4',
            practiceDates: [1, 2],
          },
        ],
      }),
    ],
    'par-coeur-2026-12-14.json',
    { type: 'application/json' },
  )
  await user.upload(await screen.findByLabelText('Choisir une sauvegarde'), file)
  const dialog = await screen.findByRole('dialog', { name: 'Importer cette sauvegarde ?' })
  expect(
    within(dialog).getByText('1 cours, 1 chapitre, 1 définition, 0 flashcard, 0 échéance'),
  ).toBeInTheDocument()
  await user.click(within(dialog).getByRole('button', { name: 'Importer' }))

  expect(
    await screen.findByText(
      'Import terminé : 1 cours, 1 chapitre, 1 définition, 0 flashcard, 0 échéance.',
    ),
  ).toBeInTheDocument()
  const courses = await courseRepository.getCourses(TEST_USER_ID)
  expect(courses.map((it) => [it.name, it.isPublic])).toEqual([
    ['Déjà là', false],
    ['Maths', false],
  ])
  const [definition] = await definitionRepository.getDefinitions(TEST_USER_ID)
  expect(definition).toEqual(expect.objectContaining({ level: 'LEVEL_4', practiceDates: [1, 2] }))
})

test('a file that is not a backup is refused without importing anything', async () => {
  const { user, courseRepository } = renderApp({ user: testUser(), path: '/settings?tab=account' })
  await user.upload(
    await screen.findByLabelText('Choisir une sauvegarde'),
    new File(['{"name": "autre"}'], 'autre.json', { type: 'application/json' }),
  )
  expect(
    await screen.findByText('Ce fichier n’est pas une sauvegarde de Par cœur, ou il est abîmé.'),
  ).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await courseRepository.getCourses(TEST_USER_ID)).toEqual([])
})
