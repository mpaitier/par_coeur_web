import type { AccountBackup, BackupFolderNames } from '../entities/AccountBackup'

// Backup files, built and read in the browser. Same as BackupRepository.kt,
// except that the files are given back to be downloaded instead of shared.
// The functions reject with a BackupException.
export interface BackupRepository {
  writeJson(backup: AccountBackup): Promise<Blob>
  // Downloads the stored images to put them in the ZIP
  writeZip(backup: AccountBackup, folders: BackupFolderNames): Promise<Blob>
  // A ZIP or a JSON alone
  read(file: Blob): Promise<AccountBackup>
}
