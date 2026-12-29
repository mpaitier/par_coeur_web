import { fireEvent, screen, within } from '@testing-library/react'
import {
  testChapter,
  testCourse,
  testDefinitionText,
  testFlashcardText,
  testYear,
} from '../../../test/builders'
import { testUser } from '../../../test/FakeAuthRepository'
import type { FakeImageRepository } from '../../../test/FakeImageRepository'
import { renderApp, TEST_USER_ID as U } from '../../../test/renderApp'
import type { ElementImage } from '../domain/entities/ElementImage'
import { MAX_SENT_PER_WEEK } from '../domain/entities/ImageQuota'

const base = {
  user: testUser(),
  years: [testYear()],
  courses: [testCourse()],
  chapters: [testChapter()],
}

const LINK = 'https://example.com/diode.png'
const uploaded = (index: number): ElementImage => ({
  url: `https://storage.test/images/${U}/old-${index}.jpg`,
  origin: 'UPLOAD',
  storagePath: `images/${U}/old-${index}.jpg`,
})
const photo = () => new File(['photo'], 'photo.png', { type: 'image/png' })

async function openNewDefinition() {
  const app = renderApp({ ...base, path: '/chapters/chapter-1' })
  await app.user.click(await screen.findByRole('button', { name: 'Nouvelle définition' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle définition' })
  await app.user.type(within(dialog).getByLabelText('Terme'), 'Diode')
  await app.user.type(within(dialog).getByLabelText('Définition'), 'Composant.')
  return { ...app, dialog }
}

test('an image from a link is added once it shows, and saved with the definition', async () => {
  const { user, dialog, definitionRepository } = await openNewDefinition()
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter par lien' }))
  const linkDialog = screen.getByRole('dialog', { name: 'Image depuis un lien' })
  const confirm = within(linkDialog).getByRole('button', { name: 'Valider' })

  await user.type(within(linkDialog).getByLabelText('Adresse de l’image'), 'example.com/a.png')
  expect(within(linkDialog).getByText(/doit commencer par https/)).toBeInTheDocument()
  await user.clear(within(linkDialog).getByLabelText('Adresse de l’image'))
  await user.type(within(linkDialog).getByLabelText('Adresse de l’image'), LINK)
  expect(confirm).toBeDisabled()
  fireEvent.load(within(linkDialog).getByAltText('Aperçu de l’image'))
  await user.click(confirm)

  // Only shown in the form until the definition is added
  expect(within(dialog).getByAltText('Image 1')).toHaveAttribute('src', LINK)
  expect(await definitionRepository.getDefinitions(U)).toHaveLength(0)
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  expect(await within(dialog).findByRole('status')).toHaveTextContent('« Diode » ajoutée')
  const [definition] = await definitionRepository.getDefinitions(U)
  expect(definition?.images).toEqual([{ url: LINK, origin: 'LINK', storagePath: '' }])
})

test('a link that does not load cannot be added', async () => {
  const { user, dialog } = await openNewDefinition()
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter par lien' }))
  const linkDialog = screen.getByRole('dialog', { name: 'Image depuis un lien' })
  await user.type(within(linkDialog).getByLabelText('Adresse de l’image'), LINK)
  fireEvent.error(within(linkDialog).getByAltText('Aperçu de l’image'))
  expect(within(linkDialog).getByRole('alert')).toHaveTextContent('Impossible d’afficher')
  expect(within(linkDialog).getByRole('button', { name: 'Valider' })).toBeDisabled()
})

test('a picked file is only sent when the definition is added', async () => {
  const { user, dialog, definitionRepository, imageRepository } = await openNewDefinition()
  const images = imageRepository as FakeImageRepository
  await user.upload(within(dialog).getByLabelText('Choisir des images sur l’appareil'), photo())
  expect(within(dialog).getByText('1 / 5')).toBeInTheDocument()
  expect(images.files.size).toBe(0)

  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))
  await within(dialog).findByRole('status')
  const [definition] = await definitionRepository.getDefinitions(U)
  expect(definition?.images.map((it) => it.origin)).toEqual(['UPLOAD'])
  expect(images.files.size).toBe(1)
})

test('when the images cannot be sent, nothing is saved and the form stays', async () => {
  const { user, dialog, definitionRepository, imageRepository } = await openNewDefinition()
  ;(imageRepository as FakeImageRepository).failUploads = true
  await user.upload(within(dialog).getByLabelText('Choisir des images sur l’appareil'), photo())
  await user.click(within(dialog).getByRole('button', { name: 'Ajouter' }))

  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Vérifie ta connexion')
  expect(within(dialog).getByLabelText('Terme')).toHaveValue('Diode')
  expect(await definitionRepository.getDefinitions(U)).toHaveLength(0)
})

test('the editor says how many images can still be sent this week', async () => {
  const { user } = renderApp({ ...base, path: '/chapters/chapter-1', imagesSentThisWeek: 48 })
  await user.click(await screen.findByRole('button', { name: 'Nouvelle définition' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle définition' })
  expect(within(dialog).getByText(/encore 2 sur 50 cette semaine/)).toBeInTheDocument()
  // Only two of the three picked files fit
  await user.upload(within(dialog).getByLabelText('Choisir des images sur l’appareil'), [
    photo(),
    photo(),
    photo(),
  ])
  expect(within(dialog).getByText('2 / 5')).toBeInTheDocument()
  expect(within(dialog).getByRole('button', { name: 'Ajouter depuis l’appareil' })).toBeDisabled()
})

test('once the limit of the week is reached, only links can be added', async () => {
  const { user } = renderApp({
    ...base,
    path: '/chapters/chapter-1',
    imagesSentThisWeek: MAX_SENT_PER_WEEK,
  })
  await user.click(await screen.findByRole('button', { name: 'Nouvelle définition' }))
  const dialog = screen.getByRole('dialog', { name: 'Nouvelle définition' })
  expect(within(dialog).getByRole('button', { name: 'Ajouter depuis l’appareil' })).toBeDisabled()
  expect(within(dialog).getByRole('button', { name: 'Ajouter par lien' })).toBeEnabled()
  expect(
    within(dialog).getByText(/Limite de 50 images importées par semaine atteinte/),
  ).toBeInTheDocument()
})

test('the images of a definition open in full screen', async () => {
  const { user } = renderApp({
    ...base,
    path: '/definitions/definition-1',
    definitions: [testDefinitionText({ images: [uploaded(0), uploaded(1)] })],
  })
  await user.click(await screen.findByRole('button', { name: 'Agrandir l’image 2' }))
  const viewer = screen.getByRole('dialog', { name: 'Image 2 sur 2' })
  await user.click(within(viewer).getByRole('button', { name: 'Image précédente' }))
  expect(screen.getByRole('dialog', { name: 'Image 1 sur 2' })).toBeInTheDocument()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('the large images beside a flashcard open in the viewer, which zooms and closes beside', async () => {
  const { user } = renderApp({
    ...base,
    path: '/flashcards/flashcard-1',
    flashcards: [testFlashcardText({ images: [uploaded(0)] })],
  })
  const aside = await screen.findByRole('complementary', { name: 'Images en grand' })
  await user.click(within(aside).getByRole('button', { name: 'Ouvrir l’image 1 en grand' }))
  const viewer = screen.getByRole('dialog', { name: 'Image 1 sur 1' })
  expect(within(viewer).getByRole('button', { name: 'Dézoomer' })).toBeDisabled()
  await user.click(within(viewer).getByRole('button', { name: 'Zoomer' }))
  expect(within(viewer).getByRole('button', { name: 'Dézoomer' })).toBeEnabled()
  expect(within(viewer).getByRole('img', { name: 'Image 1' }).style.transform).toContain(
    'scale(1.5)',
  )
  // A click on the blurred page around the image closes it
  fireEvent.mouseDown(viewer)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('removing a sent image deletes its file once the definition is saved', async () => {
  const { user, definitionRepository, imageRepository } = renderApp({
    ...base,
    path: '/definitions/definition-1',
    definitions: [testDefinitionText({ images: [uploaded(0)] })],
  })
  await user.click(await screen.findByRole('button', { name: 'Modifier' }))
  await user.click(screen.getByRole('button', { name: 'Retirer l’image 1' }))
  expect((imageRepository as FakeImageRepository).deleted).toEqual([])
  await user.click(screen.getByRole('button', { name: 'Enregistrer' }))

  expect(await screen.findByRole('button', { name: 'Modifier' })).toBeInTheDocument()
  const [definition] = await definitionRepository.getDefinitions(U)
  expect(definition?.images).toEqual([])
  expect((imageRepository as FakeImageRepository).deleted).toEqual([uploaded(0).storagePath])
})

test('the question of a flashcard gets its images from the edit dialog', async () => {
  const { user, flashcardRepository } = renderApp({
    ...base,
    path: '/flashcards/flashcard-1',
    flashcards: [testFlashcardText()],
  })
  await user.click(await screen.findByRole('button', { name: 'Modifier' }))
  const dialog = screen.getByRole('dialog', { name: 'Modifier la flashcard' })
  await user.upload(within(dialog).getByLabelText('Choisir des images sur l’appareil'), photo())
  await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))

  expect(await screen.findByRole('button', { name: 'Agrandir l’image 1' })).toBeInTheDocument()
  const [flashcard] = await flashcardRepository.getFlashcards(U)
  expect(flashcard?.images.map((it) => it.origin)).toEqual(['UPLOAD'])
})

test('the (i) button explains how to host an image and paste its link', async () => {
  const { user } = renderApp({
    user: testUser(),
    path: '/chapters/chapter-1',
    years: [testYear()],
    courses: [testCourse()],
    chapters: [testChapter()],
  })
  await user.click(await screen.findByRole('button', { name: 'Nouvelle définition' }))
  const hosting = 'Héberger une image et coller son lien'
  await user.click(screen.getByRole('button', { name: hosting }))
  const info = screen.getByRole('dialog', { name: hosting })
  expect(within(info).getByText(/limitées à 50 par semaine/)).toBeInTheDocument()
  expect(within(info).getByRole('link', { name: 'Postimages' })).toHaveAttribute(
    'href',
    'https://postimages.org',
  )
  await user.click(within(info).getByRole('button', { name: 'Compris' }))
  expect(screen.queryByRole('dialog', { name: hosting })).toBeNull()

  // Also in the link dialog, whose field still gets the focus
  await user.click(screen.getByRole('button', { name: 'Ajouter par lien' }))
  const link = screen.getByRole('dialog', { name: 'Image depuis un lien' })
  expect(within(link).getByLabelText('Adresse de l’image')).toHaveFocus()
  expect(within(link).getByRole('button', { name: hosting })).toBeInTheDocument()
})

test('an image is added to the question from the correction of its training', async () => {
  const { user, flashcardRepository, imageRepository } = renderApp({
    ...base,
    path: '/flashcard-training?ids=flashcard-1',
    flashcards: [testFlashcardText()],
  })
  const images = imageRepository as FakeImageRepository
  await user.type(await screen.findByLabelText('Ma réponse'), 'Le watt')
  await user.click(screen.getByRole('button', { name: 'Retourner la carte' }))
  await user.click(screen.getByRole('button', { name: 'Modifier' }))
  const dialog = screen.getByRole('dialog', { name: 'Modifier la flashcard' })
  await user.upload(within(dialog).getByLabelText('Choisir des images sur l’appareil'), photo())

  // The window stays open when the image cannot be sent
  images.failUploads = true
  await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
  expect(await within(dialog).findByRole('alert')).toHaveTextContent('Vérifie ta connexion')
  expect((await flashcardRepository.getFlashcards(U))[0]?.images).toEqual([])

  images.failUploads = false
  await user.click(within(dialog).getByRole('button', { name: 'Enregistrer' }))
  expect(
    await screen.findByRole('button', { name: 'Ouvrir l’image 1 en grand' }),
  ).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  const [flashcard] = await flashcardRepository.getFlashcards(U)
  expect(flashcard?.images.map((it) => it.origin)).toEqual(['UPLOAD'])
  // Still on the correction, the answer kept
  expect(screen.getByRole('region', { name: 'Ton verdict' })).toBeInTheDocument()
  expect(screen.getByLabelText('Ma réponse')).toHaveValue('Le watt')
})
