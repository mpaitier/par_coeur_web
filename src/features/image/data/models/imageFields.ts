import { textField } from '../../../../core/firebase/firestoreFields'
import { IMAGE_ORIGINS, type ElementImage } from '../../domain/entities/ElementImage'

// The "images" field of a definition or a flashcard: a list of
// { url, origin, path }, same as ImageModel.kt. An image without address is
// left out; an unknown origin is read as a link (it still shows and never
// counts in the limit).
export function imagesField(value: unknown): ElementImage[] {
  if (!Array.isArray(value)) return []
  return value.flatMap((item: unknown): ElementImage[] => {
    if (typeof item !== 'object' || item === null) return []
    const { url, origin, path } = item as Record<string, unknown>
    const address = textField(url)
    if (address === '') return []
    const known = IMAGE_ORIGINS.find((it) => it === origin)
    return known === undefined || known === 'LINK'
      ? [{ url: address, origin: 'LINK', storagePath: '' }]
      : [{ url: address, origin: known, storagePath: textField(path) }]
  })
}

export const writeImages = (images: readonly ElementImage[]) =>
  images.map((it) => ({ url: it.url, origin: it.origin, path: it.storagePath }))
