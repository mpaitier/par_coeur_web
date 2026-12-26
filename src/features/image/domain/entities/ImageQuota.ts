import { isStored, sameImage, type ElementImage, type ImageInput } from './ElementImage'

// Same limits as ImageLimits.kt: images sent from a device from Monday to
// Sunday, and images stored for a user (sent, or copied from the library)
export const MAX_SENT_PER_WEEK = 50
export const MAX_STORED_IMAGES = 1000

// Where the user stands. Links never count. Same as ImageQuota.kt.
export interface ImageQuota {
  readonly sentThisWeek: number
  readonly stored: number
}

// Images that can still be sent from the device now
export const roomInQuota = (quota: ImageQuota): number =>
  Math.max(0, Math.min(leftThisWeek(quota), MAX_STORED_IMAGES - quota.stored))

export const leftThisWeek = (quota: ImageQuota): number =>
  Math.max(0, MAX_SENT_PER_WEEK - quota.sentThisWeek)

export const isWeekReached = (quota: ImageQuota): boolean => quota.sentThisWeek >= MAX_SENT_PER_WEEK

export const isStorageFull = (quota: ImageQuota): boolean => quota.stored >= MAX_STORED_IMAGES

export const countStored = (
  elements: readonly { readonly images: readonly ElementImage[] }[],
): number => elements.reduce((sum, it) => sum + it.images.filter(isStored).length, 0)

// The quota once an editor is saved. Removing an image frees its place in the
// storage, but not in the week: it was sent all the same. original is what the
// element had when the editor opened.
export function quotaAfterSave(
  quota: ImageQuota,
  original: readonly ElementImage[],
  inputs: readonly ImageInput[],
): ImageQuota {
  const kept = inputs.flatMap((it) => (it.kind === 'existing' ? [it.image] : []))
  const removed = original.filter((it) => !kept.some((k) => sameImage(k, it)))
  const added = inputs.filter((it) => it.kind === 'file').length
  return {
    sentThisWeek: quota.sentThisWeek + added,
    stored: quota.stored - countStored([{ images: removed }]) + added,
  }
}
