// Longest side of a sent image, enough to read a diagram on a phone or a
// computer, and the JPEG quality: same as ImageCompressor.kt
const MAX_SIDE_PX = 1600
const JPEG_QUALITY = 0.8

// Turns a picked file into a JPEG small enough to be sent (a few hundred kB).
// The browser reads the rotation written by the camera (EXIF). The background
// is white: JPEG has no transparency. Rejects when the file is not an image.
export async function compressImage(file: Blob): Promise<Blob> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const ratio = Math.min(1, MAX_SIDE_PX / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * ratio))
  canvas.height = Math.max(1, Math.round(bitmap.height * ratio))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('No 2D canvas')
  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('JPEG encoding failed'))),
      'image/jpeg',
      JPEG_QUALITY,
    )
  })
}
