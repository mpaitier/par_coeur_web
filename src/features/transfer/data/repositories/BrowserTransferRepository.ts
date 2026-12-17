import { strToU8, zipSync, type Zippable } from 'fflate'
import { safeFileName } from '../../../backup/data/files/backupArchive'
import type { ExportFile } from '../../domain/entities/TermList'
import type { TransferRepository } from '../../domain/repositories/TransferRepository'
import { decodeText } from '../files/decodeText'

const MAX_TEXT_BYTES = 5 * 1024 * 1024
const BYTE_ORDER_MARK = '\uFEFF'

// Reads the lists picked by the user and makes the exports in the browser,
// like TransferRepositoryImpl.kt. The ZIP of a course is made with fflate.
export class BrowserTransferRepository implements TransferRepository {
  async readText(file: Blob): Promise<string> {
    // Refuses a file too big to be a list
    if (file.size > MAX_TEXT_BYTES) throw new Error(`File larger than ${MAX_TEXT_BYTES} bytes`)
    return decodeText(new Uint8Array(await file.arrayBuffer()))
  }

  writeFile(file: ExportFile): Blob {
    return new Blob([textOf(file)], { type: file.extension === 'csv' ? 'text/csv' : 'text/plain' })
  }

  writeArchive(files: readonly ExportFile[]): Blob {
    const zippable: Zippable = {}
    for (const file of files) {
      zippable[`${safeFileName(file.name)}.${file.extension}`] = strToU8(textOf(file))
    }
    const zip = zipSync(zippable, { level: 6 })
    return new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
  }
}

// Excel only reads the accents of a CSV in UTF-8 when it starts with a byte
// order mark
const textOf = (file: ExportFile): string =>
  file.extension === 'csv' ? BYTE_ORDER_MARK + file.content : file.content
