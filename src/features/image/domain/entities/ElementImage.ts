// Where an image comes from, same values as ImageOrigin.kt. Only UPLOAD counts
// in the limit of the user: a COPY is a file duplicated from the library, a
// LINK is a web address.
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

// Same limits as ImageLimits.kt
export const MAX_UPLOADS_PER_USER = 30
export const MAX_IMAGES_PER_ELEMENT = 5

// QUOTA_REACHED: the user already sent MAX_UPLOADS_PER_USER images.
// TOO_MANY: more than MAX_IMAGES_PER_ELEMENT on the element.
// NETWORK: offline, or Firebase Storage did not answer.
// UNREADABLE: the picked file could not be read as an image.
export type ImageError = 'QUOTA_REACHED' | 'TOO_MANY' | 'NETWORK' | 'UNREADABLE'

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

export const countUploads = (images: readonly ElementImage[]): number =>
  images.filter((it) => it.origin === 'UPLOAD').length

export const sameImage = (a: ElementImage, b: ElementImage): boolean =>
  a.url === b.url && a.storagePath === b.storagePath && a.origin === b.origin

// Images the user will have sent once an editor is saved: the current count,
// without the sent images removed from the element, with the new files
export function uploadsAfterSave(
  uploadedCount: number,
  original: readonly ElementImage[],
  inputs: readonly ImageInput[],
): number {
  const kept = inputs.flatMap((it) => (it.kind === 'existing' ? [it.image] : []))
  const removed = countUploads(original.filter((it) => !kept.some((k) => sameImage(k, it))))
  return uploadedCount - removed + inputs.filter((it) => it.kind === 'file').length
}

// Turns any failure into an ImageException, for the data layer
export const asImageException = (error: unknown): ImageException =>
  error instanceof ImageException ? error : new ImageException('NETWORK', { cause: error })

// Only http and https links are kept, like isValidImageLink in Kotlin
export function isValidImageLink(link: string): boolean {
  return /^https?:\/\/\S+$/i.test(link.trim())
}
