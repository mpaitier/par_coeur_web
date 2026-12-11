import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import {
  countUploads,
  imageErrorOf,
  isStored,
  linkImage,
  MAX_IMAGES_PER_ELEMENT,
  MAX_UPLOADS_PER_USER,
  sameImage,
  type ElementImage,
  type ImageError,
  type ImageInput,
} from '../entities/ElementImage'
import type { ImageRepository } from '../repositories/ImageRepository'

// A file left in Storage that no element uses is deleted after a day: the
// delay leaves time to an editor, maybe on another device, that has sent a
// file but not yet saved its element
export const UNUSED_IMAGE_MIN_AGE_MILLIS = 24 * 60 * 60 * 1000

export type PreparedImages =
  | { readonly ok: true; readonly images: readonly ElementImage[] }
  | { readonly ok: false; readonly error: ImageError }

// Images the user sent from the device, in all their definitions and
// flashcards. Copies from the library and links do not count.
export function uploadedImageCount(
  definitions: readonly { readonly images: readonly ElementImage[] }[],
  flashcards: readonly { readonly images: readonly ElementImage[] }[],
): number {
  return [...definitions, ...flashcards].reduce((sum, it) => sum + countUploads(it.images), 0)
}

// First step of saving an element with images: checks the limits, then sends
// the files picked on the device. If a file fails, the ones already sent are
// deleted and nothing is saved. original is what the element had before,
// empty for a new element: its sent images are already counted. Same as
// PrepareImagesUseCase.kt.
export class PrepareImagesUseCase {
  readonly #images: ImageRepository
  readonly #definitions: DefinitionRepository
  readonly #flashcards: FlashcardRepository

  constructor(
    images: ImageRepository,
    definitions: DefinitionRepository,
    flashcards: FlashcardRepository,
  ) {
    this.#images = images
    this.#definitions = definitions
    this.#flashcards = flashcards
  }

  async execute(
    userId: string,
    original: readonly ElementImage[],
    inputs: readonly ImageInput[],
  ): Promise<PreparedImages> {
    if (inputs.length > MAX_IMAGES_PER_ELEMENT) return { ok: false, error: 'TOO_MANY' }
    const newFiles = inputs.filter((it) => it.kind === 'file').length
    if (newFiles > 0) {
      const [definitions, flashcards] = await Promise.all([
        this.#definitions.getDefinitions(userId),
        this.#flashcards.getFlashcards(userId),
      ])
      const kept = inputs.flatMap((it) => (it.kind === 'existing' ? [it.image] : []))
      const removedUploads = countUploads(
        original.filter((it) => !kept.some((k) => sameImage(k, it))),
      )
      const after = uploadedImageCount(definitions, flashcards) - removedUploads + newFiles
      if (after > MAX_UPLOADS_PER_USER) return { ok: false, error: 'QUOTA_REACHED' }
    }

    const sent: ElementImage[] = []
    try {
      const images: ElementImage[] = []
      for (const input of inputs) {
        if (input.kind === 'existing') {
          images.push(input.image)
        } else {
          const uploaded = await this.#images.upload(userId, input.file)
          sent.push(uploaded)
          images.push(uploaded)
        }
      }
      return { ok: true, images }
    } catch (error) {
      await Promise.allSettled(sent.map((it) => this.#images.delete(it)))
      return { ok: false, error: imageErrorOf(error) }
    }
  }
}

// Last step of saving an element: deletes the files of the stored images it
// no longer has. A failure is ignored: the clean-up deletes later the files
// that no element uses.
export class ReleaseImagesUseCase {
  readonly #images: ImageRepository

  constructor(images: ImageRepository) {
    this.#images = images
  }

  async execute(before: readonly ElementImage[], after: readonly ElementImage[]): Promise<void> {
    const kept = new Set(after.map((it) => it.storagePath))
    const removed = before.filter((it) => isStored(it) && !kept.has(it.storagePath))
    await Promise.allSettled(removed.map((it) => this.#images.delete(it)))
  }
}

// Images of an element copied from the library. The stored files are
// duplicated in the folder of the user, so the copy keeps them when the
// author deletes theirs; they do not count in the limit. When a file cannot
// be duplicated, the copy points to the original as a link.
export class CopyImagesUseCase {
  readonly #images: ImageRepository

  constructor(images: ImageRepository) {
    this.#images = images
  }

  async execute(userId: string, images: readonly ElementImage[]): Promise<ElementImage[]> {
    const copies: ElementImage[] = []
    for (const image of images) {
      if (!isStored(image)) {
        copies.push(image)
        continue
      }
      try {
        copies.push(await this.#images.copy(userId, image))
      } catch {
        copies.push(linkImage(image.url))
      }
    }
    return copies
  }
}

// Deletes the files of the user that no definition or flashcard uses any
// more: those of a deleted chapter, course or year, of an editor closed
// without saving, or whose deletion failed
export class CleanUpImagesUseCase {
  readonly #images: ImageRepository

  constructor(images: ImageRepository) {
    this.#images = images
  }

  execute(userId: string, usedImages: readonly ElementImage[]): Promise<void> {
    const usedPaths = new Set(usedImages.filter(isStored).map((it) => it.storagePath))
    return this.#images.deleteUnused(userId, usedPaths, UNUSED_IMAGE_MIN_AGE_MILLIS)
  }
}
