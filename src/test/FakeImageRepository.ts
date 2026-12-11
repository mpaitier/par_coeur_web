import {
  ImageException,
  isStored,
  type ElementImage,
} from '../features/image/domain/entities/ElementImage'
import type { ImageRepository } from '../features/image/domain/repositories/ImageRepository'

// Files kept in a set. failUploads and failCopies make every upload or copy
// fail; the files given in unreadable fail like a file that is not an image.
export class FakeImageRepository implements ImageRepository {
  readonly files = new Set<string>()
  readonly deleted: string[] = []
  readonly unreadable = new Set<Blob>()
  failUploads = false
  failCopies = false
  lastUsedPaths: ReadonlySet<string> | null = null
  #next = 0

  upload(userId: string, file: Blob): Promise<ElementImage> {
    if (this.unreadable.has(file)) return Promise.reject(new ImageException('UNREADABLE'))
    if (this.failUploads) return Promise.reject(new ImageException('NETWORK'))
    return Promise.resolve(this.#store(userId, 'UPLOAD'))
  }

  copy(userId: string): Promise<ElementImage> {
    if (this.failCopies) return Promise.reject(new ImageException('NETWORK'))
    return Promise.resolve(this.#store(userId, 'COPY'))
  }

  delete(image: ElementImage): Promise<void> {
    if (isStored(image)) {
      this.files.delete(image.storagePath)
      this.deleted.push(image.storagePath)
    }
    return Promise.resolve()
  }

  deleteUnused(_userId: string, usedPaths: ReadonlySet<string>): Promise<void> {
    this.lastUsedPaths = usedPaths
    return Promise.resolve()
  }

  deleteAll(userId: string): Promise<void> {
    for (const path of [...this.files]) {
      if (path.startsWith(`images/${userId}/`)) this.files.delete(path)
    }
    return Promise.resolve()
  }

  #store(userId: string, origin: 'UPLOAD' | 'COPY'): ElementImage {
    const storagePath = `images/${userId}/${this.#next++}.jpg`
    this.files.add(storagePath)
    return { url: `https://storage.test/${storagePath}`, origin, storagePath }
  }
}
