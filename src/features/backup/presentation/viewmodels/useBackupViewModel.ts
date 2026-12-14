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
  type BackupError,
  type BackupFolderNames,
  type BackupFormat,
} from '../../domain/entities/AccountBackup'
import {
  backupFileName,
  BuildBackupUseCase,
  ExportBackupUseCase,
} from '../../domain/usecases/ExportBackupUseCase'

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
  readonly error: BackupError | null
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
    }),
    [container],
  )
  const [years, setYears] = useState<readonly StudyYear[]>([])
  const [state, setState] = useState<BackupState>({ exporting: null, exported: null, error: null })

  useEffect(() => container.yearRepository.observeYears(user.id, setYears), [container, user.id])

  return {
    state,
    isWorking: state.exporting !== null,
    exportBackup: async (format: BackupFormat) => {
      setState({ exporting: format, exported: null, error: null })
      try {
        const file = await actions.export.execute(user.id, format, backupFolders(years))
        downloadFile(file, backupFileName(format))
        setState({ exporting: null, exported: format, error: null })
      } catch (error) {
        setState({ exporting: null, exported: null, error: backupErrorOf(error) })
      }
    },
  }
}
