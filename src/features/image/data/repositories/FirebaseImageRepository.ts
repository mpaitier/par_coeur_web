import {
  deleteObject,
  getBytes,
  getDownloadURL,
  getMetadata,
  listAll,
  ref,
  uploadBytes,
  type FirebaseStorage,
} from 'firebase/storage'
import {
  asImageException,
  ImageException,
  isStored,
  type ElementImage,
} from '../../domain/entities/ElementImage'
import type { ImageRepository } from '../../domain/repositories/ImageRepository'
import { compressImage } from '../datasources/compressImage'

const ROOT = 'images'
const JPEG_TYPE = 'image/jpeg'
// Same limit as storage.rules
const MAX_DOWNLOAD_BYTES = 2 * 1024 * 1024

// Files of the users in Firebase Storage, one folder per user:
// images/{userId}/{fileId}.jpg, like StorageImageDataSource.kt. The rules let
// only the owner write in their folder, and every signed-in user read, to
// copy from the library. storage is only asked for on the first call: a
// project without Storage makes the calls fail, not the start of the site.
export class FirebaseImageRepository implements ImageRepository {
  readonly #storage: () => FirebaseStorage
  readonly #compress: (file: Blob) => Promise<Blob>
  readonly #newId: () => string
  readonly #clock: () => number

  constructor(
    storage: () => FirebaseStorage,
    compress: (file: Blob) => Promise<Blob> = compressImage,
    newId: () => string = () => crypto.randomUUID(),
    clock: () => number = Date.now,
  ) {
    this.#storage = storage
    this.#compress = compress
    this.#newId = newId
    this.#clock = clock
  }

  async upload(userId: string, file: Blob): Promise<ElementImage> {
    let jpeg: Blob
    try {
      jpeg = await this.#compress(file)
    } catch (error) {
      throw new ImageException('UNREADABLE', { cause: error })
    }
    return this.#store(userId, jpeg, 'UPLOAD')
  }

  async copy(userId: string, image: ElementImage): Promise<ElementImage> {
    try {
      const bytes = await getBytes(ref(this.#storage(), image.storagePath), MAX_DOWNLOAD_BYTES)
      return await this.#store(userId, new Blob([bytes], { type: JPEG_TYPE }), 'COPY')
    } catch (error) {
      throw asImageException(error)
    }
  }

  async delete(image: ElementImage): Promise<void> {
    if (!isStored(image)) return
    try {
      await deleteObject(ref(this.#storage(), image.storagePath))
    } catch (error) {
      throw asImageException(error)
    }
  }

  async deleteUnused(
    userId: string,
    usedPaths: ReadonlySet<string>,
    minAgeMillis: number,
  ): Promise<void> {
    try {
      const limit = this.#clock() - minAgeMillis
      const { items } = await listAll(ref(this.#storage(), `${ROOT}/${userId}`))
      for (const item of items) {
        if (usedPaths.has(item.fullPath)) continue
        const { timeCreated } = await getMetadata(item)
        if (Date.parse(timeCreated) < limit) await deleteObject(item)
      }
    } catch (error) {
      throw asImageException(error)
    }
  }

  async deleteAll(userId: string): Promise<void> {
    const { items } = await listAll(ref(this.#storage(), `${ROOT}/${userId}`))
    await Promise.all(items.map((item) => deleteObject(item)))
  }

  async #store(userId: string, jpeg: Blob, origin: 'UPLOAD' | 'COPY'): Promise<ElementImage> {
    try {
      const file = ref(this.#storage(), `${ROOT}/${userId}/${this.#newId()}.jpg`)
      await uploadBytes(file, jpeg, { contentType: JPEG_TYPE })
      return { url: await getDownloadURL(file), origin, storagePath: file.fullPath }
    } catch (error) {
      throw asImageException(error)
    }
  }
}
