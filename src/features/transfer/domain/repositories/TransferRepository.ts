import type { ExportFile } from '../entities/TermList'

// Files read for an import and written for an export, in the browser. Same
// as TransferRepository.kt, except that the files are given back to be
// downloaded instead of shared.
export interface TransferRepository {
  // Text of a file chosen by the user; rejects when it is too big or cannot
  // be read
  readText(file: Blob): Promise<string>
  writeFile(file: ExportFile): Blob
  // The files in one ZIP
  writeArchive(files: readonly ExportFile[]): Blob
}
