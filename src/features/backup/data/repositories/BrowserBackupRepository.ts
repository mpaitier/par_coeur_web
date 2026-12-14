import { strToU8, unzipSync, zipSync, type Zippable } from 'fflate'
import {
  BackupException,
  type AccountBackup,
  type BackupFolderNames,
} from '../../domain/entities/AccountBackup'
import type { BackupRepository } from '../../domain/repositories/BackupRepository'
import { BACKUP_JSON_NAME, backupJsonText, buildArchive } from '../files/backupArchive'
import { fromBackupModel } from '../models/BackupModel'

const MAX_JSON_BYTES = 50 * 1024 * 1024
const MAX_IMAGE_BYTES = 15 * 1024 * 1024

type Fetch = (url: string) => Promise<Response>

// Builds and reads the backups in the browser, like BackupRepositoryImpl.kt.
// The ZIP is made with fflate; its images are downloaded from Firebase
// Storage, whose CORS settings allow the site (storage-cors.json).
export class BrowserBackupRepository implements BackupRepository {
  readonly #fetch: Fetch

  constructor(fetchUrl: Fetch = (url) => fetch(url)) {
    this.#fetch = fetchUrl
  }

  writeJson(backup: AccountBackup): Promise<Blob> {
    return Promise.resolve(new Blob([backupJsonText(backup)], { type: 'application/json' }))
  }

  async writeZip(backup: AccountBackup, folders: BackupFolderNames): Promise<Blob> {
    const files: Zippable = {}
    for (const entry of buildArchive(backup, folders)) {
      if (entry.kind === 'text') {
        files[entry.path] = strToU8(entry.content)
      } else {
        // An image whose file no longer exists is left out. The images are
        // already compressed: stored as they are.
        const bytes = await this.#download(entry.url)
        if (bytes) files[entry.path] = [bytes, { level: 0 }]
      }
    }
    const zip = zipSync(files, { level: 6 })
    return new Blob([zip as Uint8Array<ArrayBuffer>], { type: 'application/zip' })
  }

  async read(file: Blob): Promise<AccountBackup> {
    let bytes: Uint8Array
    try {
      bytes = new Uint8Array(await file.arrayBuffer())
    } catch (error) {
      throw new BackupException('FILE', { cause: error })
    }
    // A ZIP starts with PK
    if (bytes[0] !== 0x50 || bytes[1] !== 0x4b) {
      if (bytes.length > MAX_JSON_BYTES) throw new BackupException('NOT_A_BACKUP')
      return fromBackupModel(parseJson(bytes))
    }

    let entries: Record<string, Uint8Array>
    try {
      entries = unzipSync(bytes, {
        // The names of the ZIP are only used as keys, never as paths
        filter: (entry) =>
          (entry.name.split('/').at(-1) === BACKUP_JSON_NAME &&
            entry.originalSize <= MAX_JSON_BYTES) ||
          (entry.name.includes('images/') &&
            !entry.name.endsWith('/') &&
            entry.originalSize <= MAX_IMAGE_BYTES),
      })
    } catch (error) {
      throw new BackupException('NOT_A_BACKUP', { cause: error })
    }
    let json: Uint8Array | undefined
    const images = new Map<string, Blob>()
    for (const [name, content] of Object.entries(entries)) {
      if (name.split('/').at(-1) === BACKUP_JSON_NAME) {
        json ??= content
      } else {
        const path = `images/${name.slice(name.lastIndexOf('images/') + 'images/'.length)}`
        images.set(path, new Blob([content as Uint8Array<ArrayBuffer>], { type: 'image/jpeg' }))
      }
    }
    if (!json) throw new BackupException('NOT_A_BACKUP')
    return fromBackupModel(parseJson(json), images)
  }

  // null when the server no longer has the file
  async #download(url: string): Promise<Uint8Array | null> {
    let response: Response
    try {
      response = await this.#fetch(url)
    } catch (error) {
      throw new BackupException('NETWORK', { cause: error })
    }
    if (response.status === 404 || response.status === 403) return null
    if (!response.ok) throw new BackupException('NETWORK')
    const bytes = new Uint8Array(await response.arrayBuffer())
    return bytes.length > MAX_IMAGE_BYTES ? null : bytes
  }
}

function parseJson(bytes: Uint8Array): unknown {
  try {
    return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes)) as unknown
  } catch (error) {
    throw new BackupException('NOT_A_BACKUP', { cause: error })
  }
}
