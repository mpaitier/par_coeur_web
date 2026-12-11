import type { ElementImage } from '../entities/ElementImage'

// Images stored in Firebase Storage, in a folder per user. The functions
// reject with an ImageException when they fail. Same as ImageRepository.kt.
export interface ImageRepository {
  // Compresses the picked file and sends it. Resolves with an image of origin UPLOAD.
  upload(userId: string, file: Blob): Promise<ElementImage>
  // Duplicates a stored image of the library into the folder of the user.
  // Resolves with an image of origin COPY.
  copy(userId: string, image: ElementImage): Promise<ElementImage>
  // Deletes the file of a stored image; nothing to do for a link
  delete(image: ElementImage): Promise<void>
  // Deletes the files of the user that no element uses any more and that are
  // older than minAgeMillis (an editor may be about to save a new one)
  deleteUnused(userId: string, usedPaths: ReadonlySet<string>, minAgeMillis: number): Promise<void>
  // Every file of the user, when the account is deleted
  deleteAll(userId: string): Promise<void>
}
