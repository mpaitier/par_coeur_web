import { useEffect, useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { downloadFile } from '../../../../core/utils/downloadFile'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { periodsOf } from '../../../year/domain/entities/PeriodType'
import type { StudyYear } from '../../../year/domain/entities/StudyYear'
import { yearPlaceLabel } from '../../../year/presentation/components/yearLabels'
import {
  backupErrorOf,
  placeKey,
  type AccountBackup,
  type BackupError,
  type BackupFolderNames,
  type BackupFormat,
  type ImportSummary,
} from '../../domain/entities/AccountBackup'
import {
  backupFileName,
  BuildBackupUseCase,
  ExportBackupUseCase,
} from '../../domain/usecases/ExportBackupUseCase'
import { ImportBackupUseCase } from '../../domain/usecases/ImportBackupUseCase'

// Folders of the ZIP, named like on the site ("L1 · S1")
export function backupFolders(years: readonly StudyYear[]): BackupFolderNames {
  const places = new Map<string, string>()
  for (const year of years) {
    for (const period of periodsOf(year.periodType)) {
      places.set(placeKey(year.id, period), yearPlaceLabel(year, period))
    }
  }
  return { places, unplaced: 'Sans année' }
}

export interface BackupState {
  readonly exporting: BackupFormat | null
  readonly exported: BackupFormat | null
  readonly reading: boolean
  // A file read, waiting for the user to confirm the import
  readonly pending: AccountBackup | null
  readonly importing: boolean
  readonly imported: ImportSummary | null
  readonly error: BackupError | null
}

const IDLE: BackupState = {
  exporting: null,
  exported: null,
  reading: false,
  pending: null,
  importing: false,
  imported: null,
  error: null,
}

// The backup part of the account tab, like BackupViewModel.kt
export function useBackupViewModel() {
  const user = useCurrentUser()
  const container = useAppContainer()
  const actions = useMemo(
    () => ({
      export: new ExportBackupUseCase(
        new BuildBackupUseCase({
          years: container.yearRepository,
          courses: container.courseRepository,
          chapters: container.chapterRepository,
          definitions: container.definitionRepository,
          flashcards: container.flashcardRepository,
          deadlines: container.deadlineRepository,
          profile: container.profileRepository,
        }),
        container.backupRepository,
      ),
      import: new ImportBackupUseCase({
        years: container.yearRepository,
        courses: container.courseRepository,
        chapters: container.chapterRepository,
        definitions: container.definitionRepository,
        flashcards: container.flashcardRepository,
        deadlines: container.deadlineRepository,
        images: container.imageRepository,
        imageUsage: container.imageUsageRepository,
      }),
    }),
    [container],
  )
  const [years, setYears] = useState<readonly StudyYear[]>([])
  const [state, setState] = useState<BackupState>(IDLE)

  useEffect(() => container.yearRepository.observeYears(user.id, setYears), [container, user.id])

  return {
    state,
    isWorking: state.exporting !== null || state.reading || state.importing,
    exportBackup: async (format: BackupFormat) => {
      setState({ ...IDLE, exporting: format })
      try {
        const file = await actions.export.execute(user.id, format, backupFolders(years))
        downloadFile(file, backupFileName(format))
        setState({ ...IDLE, exported: format })
      } catch (error) {
        setState({ ...IDLE, error: backupErrorOf(error) })
      }
    },
    // Reads the file, then asks for a confirmation with what it holds
    pickFile: async (file: Blob) => {
      setState({ ...IDLE, reading: true })
      try {
        const backup = await container.backupRepository.read(file)
        setState({ ...IDLE, pending: backup })
      } catch (error) {
        setState({ ...IDLE, error: backupErrorOf(error) })
      }
    },
    cancelImport: () => setState(IDLE),
    confirmImport: async () => {
      const backup = state.pending
      if (backup === null) return
      setState({ ...IDLE, importing: true })
      try {
        const summary = await actions.import.execute(user.id, backup)
        setState({ ...IDLE, imported: summary })
      } catch (error) {
        setState({ ...IDLE, error: backupErrorOf(error) })
      }
    },
  }
}
