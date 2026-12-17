import { unzipSync } from 'fflate'
import { screen, within } from '@testing-library/react'
import {
  testChapter,
  testCourse,
  testDefinitionText,
  testFlashcardText,
  testProgress,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import { renderApp, TEST_USER_ID as U } from '../../../test/renderApp'

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter()],
}

const paste = async (user: ReturnType<typeof renderApp>['user'], text: string) => {
  const field = await screen.findByLabelText('Liste à importer')
  await user.click(field)
  await user.paste(text)
}

test('a list pasted in a chapter is previewed, then imported without its duplicates', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/chapters/chapter-1',
    definitions: [testDefinitionText({ term: 'Diode', content: 'Ancienne' })],
  })
  await user.click(await screen.findByRole('button', { name: 'Importer une liste' }))
  await paste(user, 'Anode : électrode positive\ndiode : nouvelle\nTitre seul\nCathode : négative')
  await user.click(screen.getByRole('button', { name: 'Aperçu' }))

  expect(screen.getByRole('radio', { name: 'Auto : Deux-points :' })).toBeChecked()
  expect(screen.getByRole('radio', { name: 'Définitions' })).toBeChecked()
  const rows = screen.getByRole('list', { name: 'Éléments à importer' })
  expect(within(rows).getAllByRole('checkbox')).toHaveLength(3)
  expect(within(rows).getByText('Ligne 2 · Doublon, ignoré')).toBeInTheDocument()
  expect(screen.getByText('2 à ajouter · 1 ignoré')).toBeInTheDocument()
  expect(screen.getByText('Ligne 3 · pas de séparateur')).toBeInTheDocument()
  // A row can be unchecked
  await user.click(within(rows).getByRole('checkbox', { name: /Cathode/ }))
  await user.click(screen.getByRole('button', { name: 'Importer 1 définition' }))

  expect(await screen.findByText('Import terminé')).toBeInTheDocument()
  expect(screen.getByText('1 définition ajoutée')).toBeInTheDocument()
  const texts = await stores.definitions.getAll(U)
  expect(texts.map((it) => [it.term, it.content])).toEqual([
    ['Diode', 'Ancienne'],
    ['Anode', 'électrode positive'],
  ])
  await user.click(screen.getByRole('button', { name: 'Retour au chapitre' }))
  expect(await screen.findByText('Anode')).toBeInTheDocument()
})

test('replace keeps the progress and the back arrow returns to the text', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/chapters/chapter-1/import',
    definitions: [testDefinitionText({ term: 'Diode', content: 'Ancienne' })],
    progress: [testProgress({ level: 'LEVEL_4' })],
  })
  await paste(user, 'Diode;Nouvelle')
  await user.click(screen.getByRole('button', { name: 'Aperçu' }))
  await user.click(screen.getByRole('radio', { name: 'Remplacer' }))
  expect(screen.getByText('Ligne 1 · Doublon, sa définition remplace l’autre')).toBeInTheDocument()

  // Back to the text, which is kept
  await user.click(screen.getByRole('button', { name: 'Retour' }))
  expect(screen.getByLabelText('Liste à importer')).toHaveValue('Diode;Nouvelle')
  await user.click(screen.getByRole('button', { name: 'Aperçu' }))
  await user.click(screen.getByRole('button', { name: 'Importer 1 définition' }))

  expect(await screen.findByText('1 élément remplacé, avec sa progression')).toBeInTheDocument()
  expect((await stores.definitions.getAll(U))[0]?.content).toBe('Nouvelle')
  expect((await stores.progress.getAll(U))[0]?.level).toBe('LEVEL_4')
})

test('from the flashcards tab, a file is imported as flashcards', async () => {
  const { user, stores } = renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
    flashcards: [testFlashcardText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Importer une liste' }))
  const file = new File(['\uFEFFOhm ?\tUnité de résistance\r\n'], 'liste.txt', {
    type: 'text/plain',
  })
  await user.upload(screen.getByLabelText('Fichier à importer'), file)

  expect(await screen.findByRole('radio', { name: 'Flashcards' })).toBeChecked()
  expect(screen.getByRole('radio', { name: 'Auto : Tabulation' })).toBeChecked()
  await user.click(screen.getByRole('button', { name: 'Importer 1 flashcard' }))

  expect(await screen.findByText('1 flashcard ajoutée')).toBeInTheDocument()
  expect((await stores.flashcards.getAll(U)).map((it) => it.question)).toEqual([
    'Unité de la tension ?',
    'Ohm ?',
  ])
})

test('custom separators read an export of Quizlet', async () => {
  const { user } = renderApp({ ...base, path: '/chapters/chapter-1/import' })
  await paste(user, 'Os ?---Fémur;Muscle ?---Biceps;')
  await user.click(screen.getByRole('button', { name: 'Aperçu' }))
  // Read with semicolons, the whole text gives one wrong entry
  expect(screen.getByText('1 à ajouter')).toBeInTheDocument()

  await user.click(screen.getByRole('radio', { name: 'Personnalisé' }))
  await user.type(screen.getByLabelText('Terme / définition'), '---')
  await user.type(screen.getByLabelText('Entre éléments'), ';')

  expect(screen.getByText('2 à ajouter')).toBeInTheDocument()
  const rows = screen.getByRole('list', { name: 'Éléments à importer' })
  expect(within(rows).getByText('Muscle ?')).toBeInTheDocument()
  expect(within(rows).getByText('Biceps')).toBeInTheDocument()
})

test('a text without anything to import says so', async () => {
  const { user } = renderApp({ ...base, path: '/chapters/chapter-1/import' })
  await paste(user, '   \n  ')
  expect(screen.getByRole('button', { name: 'Aperçu' })).toBeDisabled()
  await paste(user, '\n\n;\n')
  await user.click(screen.getByRole('button', { name: 'Aperçu' }))
  expect(screen.getByRole('alert')).toHaveTextContent('Ce texte ne contient aucune ligne')
})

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

test('a chapter is downloaded as a CSV that reads back as it was', async () => {
  const downloads = captureDownloads()
  const { user } = renderApp({
    ...base,
    path: '/chapters/chapter-1',
    definitions: [testDefinitionText({ term: 'Diode', content: 'Sens unique ; passant' })],
  })
  await user.click(await screen.findByRole('button', { name: 'Exporter le chapitre' }))
  const dialog = screen.getByRole('dialog', { name: 'Exporter le chapitre' })
  expect(within(dialog).getByRole('radio', { name: 'CSV' })).toBeChecked()
  await user.click(within(dialog).getByRole('button', { name: 'Télécharger' }))

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(downloads.names).toEqual(['Diodes - définitions.csv'])
  const bytes = new Uint8Array(await downloads.files[0]!.arrayBuffer())
  expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)).toBe(
    '\uFEFFDiode;"Sens unique ; passant"\r\n',
  )
})

test('the flashcards of a chapter are copied as text with tabs', async () => {
  const { user } = renderApp({
    ...base,
    path: '/chapters/chapter-1?tab=flashcards',
    flashcards: [testFlashcardText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Exporter le chapitre' }))
  const dialog = screen.getByRole('dialog', { name: 'Exporter le chapitre' })
  expect(within(dialog).getByRole('radio', { name: 'Flashcards' })).toBeChecked()
  await user.click(within(dialog).getByRole('radio', { name: 'Tabulations' }))
  await user.click(within(dialog).getByRole('button', { name: 'Copier le texte' }))

  expect(await within(dialog).findByRole('status')).toHaveTextContent('Liste copiée.')
  expect(await navigator.clipboard.readText()).toBe('Unité de la tension ?\tLe volt\n')
})

test('a course is downloaded as a ZIP, and an empty kind says so', async () => {
  const downloads = captureDownloads()
  const { user } = renderApp({
    ...base,
    path: '/courses/course-1',
    chapters: [testChapter(), testChapter({ id: 'c2', title: 'Transistors', position: 1 })],
    definitions: [
      testDefinitionText(),
      testDefinitionText({ id: 'd2', chapterId: 'c2', term: 'Base' }),
    ],
  })
  await user.click(await screen.findByRole('button', { name: 'Exporter le cours' }))
  const dialog = screen.getByRole('dialog', { name: 'Exporter le cours' })
  expect(within(dialog).queryByRole('button', { name: 'Copier le texte' })).not.toBeInTheDocument()
  await user.click(within(dialog).getByRole('radio', { name: 'Flashcards' }))
  await user.click(within(dialog).getByRole('button', { name: 'Télécharger' }))
  expect(within(dialog).getByRole('alert')).toHaveTextContent('Aucune flashcard à exporter.')

  await user.click(within(dialog).getByRole('radio', { name: 'Définitions' }))
  await user.click(within(dialog).getByRole('button', { name: 'Télécharger' }))
  expect(downloads.names).toEqual(['Électronique - définitions.zip'])
  const files = unzipSync(new Uint8Array(await downloads.files[0]!.arrayBuffer()))
  expect(Object.keys(files)).toEqual(['01 - Diodes.csv', '02 - Transistors.csv'])
})
