import {
  testChapter,
  testCourse,
  testDefinitionText,
  testFlashcardText,
} from '../../../test/builders'
import { FakeImageRepository } from '../../../test/FakeImageRepository'
import { FakeLibraryRepository } from '../../../test/FakeLibraryRepository'
import { createTestRepositories, TEST_USER_ID as U } from '../../../test/renderApp'
import { imagesField, writeImages } from '../data/models/imageFields'
import { CopyLibraryUseCases } from '../../library/domain/usecases/LibraryUseCases'
import {
  isValidImageLink,
  linkImage,
  MAX_IMAGES_PER_ELEMENT,
  MAX_UPLOADS_PER_USER,
  uploadsAfterSave,
  type ElementImage,
  type ImageInput,
} from './entities/ElementImage'
import {
  CleanUpImagesUseCase,
  CopyImagesUseCase,
  PrepareImagesUseCase,
  ReleaseImagesUseCase,
} from './usecases/ImageUseCases'

const link = linkImage('https://example.com/cell.png')
const uploaded = (index: number): ElementImage => ({
  url: `https://storage.test/images/${U}/old-${index}.jpg`,
  origin: 'UPLOAD',
  storagePath: `images/${U}/old-${index}.jpg`,
})
const copied: ElementImage = {
  url: `https://storage.test/images/${U}/copy.jpg`,
  origin: 'COPY',
  storagePath: `images/${U}/copy.jpg`,
}
const file = (name = 'photo'): ImageInput => ({
  kind: 'file',
  file: new Blob([name], { type: 'image/png' }),
  previewUrl: `blob:${name}`,
})
const existing = (image: ElementImage): ImageInput => ({ kind: 'existing', image })

// An account holding `count` sent images, half on definitions, half on flashcards
function withUploads(count: number) {
  const half = Math.floor(count / 2)
  const images = new FakeImageRepository()
  const repositories = createTestRepositories({
    definitions: [
      testDefinitionText({ images: Array.from({ length: half }, (_, i) => uploaded(i)) }),
    ],
    flashcards: [
      testFlashcardText({
        images: Array.from({ length: count - half }, (_, i) => uploaded(half + i)),
      }),
    ],
  })
  const prepare = new PrepareImagesUseCase(
    images,
    repositories.definitionRepository,
    repositories.flashcardRepository,
  )
  return { images, prepare }
}

test('picked files are sent and the other images are kept, in order', async () => {
  const { images, prepare } = withUploads(0)
  const result = await prepare.execute(U, [link], [file('a'), existing(link), file('b')])
  expect(result.ok && result.images.map((it) => it.origin)).toEqual(['UPLOAD', 'LINK', 'UPLOAD'])
  expect(images.files.size).toBe(2)
})

test('a new file is refused once the limit is reached, a link is not', async () => {
  const { images, prepare } = withUploads(MAX_UPLOADS_PER_USER)
  expect(await prepare.execute(U, [], [file()])).toEqual({ ok: false, error: 'QUOTA_REACHED' })
  expect(images.files.size).toBe(0)
  expect(await prepare.execute(U, [], [existing(link)])).toEqual({ ok: true, images: [link] })
})

test('replacing a sent image of the element frees its place', async () => {
  const { prepare } = withUploads(MAX_UPLOADS_PER_USER)
  const result = await prepare.execute(U, [uploaded(0)], [file()])
  expect(result.ok).toBe(true)
})

test('an element has at most a few images', async () => {
  const { prepare } = withUploads(0)
  const inputs = Array.from({ length: MAX_IMAGES_PER_ELEMENT + 1 }, () => existing(link))
  expect(await prepare.execute(U, [], inputs)).toEqual({ ok: false, error: 'TOO_MANY' })
})

test('when a file fails, the files already sent are deleted', async () => {
  const { images, prepare } = withUploads(0)
  const bad = file('bad')
  if (bad.kind === 'file') images.unreadable.add(bad.file)
  const result = await prepare.execute(U, [], [file('good'), bad])
  expect(result).toEqual({ ok: false, error: 'UNREADABLE' })
  expect(images.files.size).toBe(0)
  expect(images.deleted).toHaveLength(1)
})

test('the count shown in the editor follows the removed and the new images', () => {
  expect(uploadsAfterSave(10, [uploaded(0), link], [existing(link), file()])).toBe(10)
  expect(uploadsAfterSave(10, [uploaded(0)], [existing(uploaded(0)), file()])).toBe(11)
  expect(uploadsAfterSave(10, [copied], [])).toBe(10)
})

test('saving deletes the stored images the element no longer has', async () => {
  const images = new FakeImageRepository()
  await new ReleaseImagesUseCase(images).execute([link, uploaded(0), copied], [copied])
  expect(images.deleted).toEqual([`images/${U}/old-0.jpg`])
})

test('copied images are duplicated, links are kept, a failed copy points to the original', async () => {
  const images = new FakeImageRepository()
  const copies = await new CopyImagesUseCase(images).execute(U, [uploaded(0), link])
  expect(copies[0]?.origin).toBe('COPY')
  expect(images.files.has(copies[0]?.storagePath ?? '')).toBe(true)
  expect(copies[1]).toEqual(link)

  images.failCopies = true
  expect(await new CopyImagesUseCase(images).execute(U, [uploaded(0)])).toEqual([
    linkImage(uploaded(0).url),
  ])
})

test('the clean-up keeps the files still used', async () => {
  const images = new FakeImageRepository()
  await new CleanUpImagesUseCase(images).execute(U, [link, uploaded(0), copied])
  expect(images.lastUsedPaths).toEqual(new Set([`images/${U}/old-0.jpg`, `images/${U}/copy.jpg`]))
})

test('only http and https links are accepted', () => {
  expect(isValidImageLink('https://example.com/a.png')).toBe(true)
  expect(isValidImageLink('  http://example.com/a  ')).toBe(true)
  expect(isValidImageLink('ftp://example.com/a.png')).toBe(false)
  expect(isValidImageLink('javascript:alert(1)')).toBe(false)
  expect(isValidImageLink('https://')).toBe(false)
  expect(isValidImageLink('https://example.com/a b.png')).toBe(false)
  expect(isValidImageLink('example.com/a.png')).toBe(false)
})

test('the images field reads what the app writes, and old documents have none', () => {
  const images = [link, uploaded(0)]
  expect(imagesField(writeImages(images))).toEqual(images)
  expect(imagesField(undefined)).toEqual([])
  // Unknown origin: a link without file; no address: left out
  expect(
    imagesField([
      { url: 'https://a.png', origin: 'SOMETHING', path: 'images/x.jpg' },
      { url: '', origin: 'LINK' },
    ]),
  ).toEqual([linkImage('https://a.png')])
})

test('a definition copied from the library brings its images', async () => {
  const sharedImage: ElementImage = {
    url: 'https://storage.test/images/author/cell.jpg',
    origin: 'UPLOAD',
    storagePath: 'images/author/cell.jpg',
  }
  const images = new FakeImageRepository()
  const repositories = createTestRepositories({
    courses: [testCourse()],
    chapters: [testChapter()],
  })
  const library = new FakeLibraryRepository({
    entries: [],
    courses: [
      {
        id: 'shared',
        name: 'Biologie',
        color: 0,
        numberedChapters: false,
        chapterSortOrder: 'CREATION',
        teachers: [],
        chapters: [
          {
            id: 'shared-chapter',
            title: 'La cellule',
            position: 0,
            teacherIds: [],
            definitions: [
              { id: 'shared-def', term: 'Cellule', content: 'Unité', images: [sharedImage, link] },
            ],
            flashcards: [],
          },
        ],
      },
    ],
  })
  const copy = new CopyLibraryUseCases(library, { ...repositories, imageRepository: images })

  await copy.copyDefinition(U, 'shared-def', 'chapter-1')

  const [definition] = await repositories.definitionRepository.getDefinitions(U)
  expect(definition?.images.map((it) => it.origin)).toEqual(['COPY', 'LINK'])
  expect(images.files.has(definition?.images[0]?.storagePath ?? '')).toBe(true)
})
