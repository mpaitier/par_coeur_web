// Where an image comes from, same values as ImageOrigin.kt. An UPLOAD counts
// in the limit of the week, a COPY (a file duplicated from the library) only
// in the stored images, and a LINK (a web address) in neither. See ImageQuota.
export const IMAGE_ORIGINS = ['LINK', 'UPLOAD', 'COPY'] as const
export type ImageOrigin = (typeof IMAGE_ORIGINS)[number]

// An image shown with a definition or with the question of a flashcard. url is
// what is displayed; storagePath is the file in Firebase Storage, empty for a
// link. Same as ElementImage.kt.
export interface ElementImage {
  readonly url: string
  readonly origin: ImageOrigin
  readonly storagePath: string
}

// An image in an editor, before saving: already saved (or a link), or a file
// picked on the device, sent when the element is saved. previewUrl is the
// local address used to show it until then.
export type ImageInput =
  | { readonly kind: 'existing'; readonly image: ElementImage }
  | { readonly kind: 'file'; readonly file: Blob; readonly previewUrl: string }

// Same limit as ImageLimits.kt; those of the account are in ImageQuota
export const MAX_IMAGES_PER_ELEMENT = 5

// WEEK_REACHED: the user already sent MAX_SENT_PER_WEEK images this week.
// STORAGE_FULL: MAX_STORED_IMAGES images are already stored for the user.
// TOO_MANY: more than MAX_IMAGES_PER_ELEMENT on the element.
// NETWORK: offline, or Firebase Storage did not answer.
// UNREADABLE: the picked file could not be read as an image.
export type ImageError = 'WEEK_REACHED' | 'STORAGE_FULL' | 'TOO_MANY' | 'NETWORK' | 'UNREADABLE'

export class ImageException extends Error {
  readonly error: ImageError

  constructor(error: ImageError, options?: ErrorOptions) {
    super(error, options)
    this.error = error
  }
}

export const imageErrorOf = (error: unknown): ImageError =>
  error instanceof ImageException ? error.error : 'NETWORK'

export const linkImage = (url: string): ElementImage => ({ url, origin: 'LINK', storagePath: '' })

export const isStored = (image: ElementImage): boolean =>
  image.origin !== 'LINK' && image.storagePath !== ''

export const sameImage = (a: ElementImage, b: ElementImage): boolean =>
  a.url === b.url && a.storagePath === b.storagePath && a.origin === b.origin

// Turns any failure into an ImageException, for the data layer
export const asImageException = (error: unknown): ImageException =>
  error instanceof ImageException ? error : new ImageException('NETWORK', { cause: error })

// Only http and https links are kept, like isValidImageLink in Kotlin
export function isValidImageLink(link: string): boolean {
  return /^https?:\/\/\S+$/i.test(link.trim())
}
