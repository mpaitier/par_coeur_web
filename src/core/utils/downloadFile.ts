// Saves a file made in the browser in the downloads of the user
export function downloadFile(file: Blob, name: string): void {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  // Some browsers start the download a moment after the click
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
