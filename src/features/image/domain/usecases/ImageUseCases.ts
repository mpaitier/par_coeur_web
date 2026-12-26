import type { DefinitionRepository } from '../../../definition/domain/repositories/DefinitionRepository'
import type { FlashcardRepository } from '../../../flashcard/domain/repositories/FlashcardRepository'
import {
  imageErrorOf,
  isStored,
  linkImage,
  MAX_IMAGES_PER_ELEMENT,
  type ElementImage,
  type ImageError,
  type ImageInput,
} from '../entities/ElementImage'
import {
  countStored,
  MAX_SENT_PER_WEEK,
  MAX_STORED_IMAGES,
  quotaAfterSave,
  type ImageQuota,
} from '../entities/ImageQuota'
import type { ImageRepository } from '../repositories/ImageRepository'
import type { ImageUsageRepository } from '../repositories/ImageUsageRepository'

// A file left in Storage that no element uses is deleted after a day: the
// delay leaves time to an editor, maybe on another device, that has sent a
// file but not yet saved its element
export const UNUSED_IMAGE_MIN_AGE_MILLIS = 24 * 60 * 60 * 1000

export type PreparedImages =
  | { readonly ok: true; readonly images: readonly ElementImage[] }
  | { readonly ok: false; readonly error: ImageError }

// Images sent this week, and images stored in all the definitions and
// flashcards of the user, like ObserveImageQuotaUseCase.kt
export class GetImageQuotaUseCase {
  readonly #definitions: DefinitionRepository
  readonly #flashcards: FlashcardRepository
  readonly #usage: ImageUsageRepository

  constructor(
    definitions: DefinitionRepository,
    flashcards: FlashcardRepository,
    usage: ImageUsageRepository,
  ) {
    this.#definitions = definitions
    this.#flashcards = flashcards
    this.#usage = usage
  }

  async execute(userId: string): Promise<ImageQuota> {
    const [definitions, flashcards, sentThisWeek] = await Promise.all([
      this.#definitions.getDefinitions(userId),
      this.#flashcards.getFlashcards(userId),
      this.#usage.getSentThisWeek(userId),
    ])
    return { sentThisWeek, stored: countStored([...definitions, ...flashcards]) }
  }
}

// First step of saving an element with images: checks the limits, then sends
// the files picked on the device. If a file fails, the ones already sent are
// deleted, nothing is saved and nothing counts in the week. original is what
// the element had before, empty for a new element: its images are already
// counted as stored. Same as PrepareImagesUseCase.kt.
export class PrepareImagesUseCase {
  readonly #images: ImageRepository
  readonly #usage: ImageUsageRepository
  readonly #getQuota: GetImageQuotaUseCase

  constructor(
    images: ImageRepository,
    usage: ImageUsageRepository,
    getQuota: GetImageQuotaUseCase,
  ) {
    this.#images = images
    this.#usage = usage
    this.#getQuota = getQuota
  }

  async execute(
    userId: string,
    original: readonly ElementImage[],
    inputs: readonly ImageInput[],
  ): Promise<PreparedImages> {
    if (inputs.length > MAX_IMAGES_PER_ELEMENT) return { ok: false, error: 'TOO_MANY' }
    if (inputs.some((it) => it.kind === 'file')) {
      let quota: ImageQuota
      try {
        quota = quotaAfterSave(await this.#getQuota.execute(userId), original, inputs)
      } catch (error) {
        return { ok: false, error: imageErrorOf(error) }
      }
      if (quota.sentThisWeek > MAX_SENT_PER_WEEK) return { ok: false, error: 'WEEK_REACHED' }
      if (quota.stored > MAX_STORED_IMAGES) return { ok: false, error: 'STORAGE_FULL' }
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
      if (sent.length > 0) await this.#usage.recordSent(userId, sent.length)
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
// author deletes theirs; they do not count in the limit of the week. When a
// file cannot be duplicated, or once the user has MAX_STORED_IMAGES images,
// the copy points to the original as a link. The elements must be saved one
// after the other, for the images already copied to be counted.
export class CopyImagesUseCase {
  readonly #images: ImageRepository
  readonly #getQuota: GetImageQuotaUseCase

  constructor(images: ImageRepository, getQuota: GetImageQuotaUseCase) {
    this.#images = images
    this.#getQuota = getQuota
  }

  async execute(userId: string, images: readonly ElementImage[]): Promise<readonly ElementImage[]> {
    if (!images.some(isStored)) return images
    let { stored } = await this.#getQuota.execute(userId)
    const copies: ElementImage[] = []
    for (const image of images) {
      const copy =
        isStored(image) && stored >= MAX_STORED_IMAGES
          ? linkImage(image.url)
          : await this.#duplicate(userId, image)
      if (isStored(copy)) stored += 1
      copies.push(copy)
    }
    return copies
  }

  async #duplicate(userId: string, image: ElementImage): Promise<ElementImage> {
    if (!isStored(image)) return image
    try {
      return await this.#images.copy(userId, image)
    } catch {
      return linkImage(image.url)
    }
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
