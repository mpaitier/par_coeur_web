import { useMemo, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { downloadFile } from '../../../../core/utils/downloadFile'
import { safeFileName } from '../../../backup/data/files/backupArchive'
import type { ExportFormat, TransferKind } from '../../domain/entities/TermList'
import { BuildTermExportUseCase } from '../../domain/usecases/TransferUseCases'

// What is exported: one chapter, or every chapter of a course
export type ExportTarget =
  | { readonly kind: 'chapter'; readonly chapterId: string }
  | { readonly kind: 'course'; readonly courseId: string }

// EMPTY: nothing of the chosen kind to export. FILE: the file could not be
// made. COPY: the browser refused to copy the text.
export type ExportError = 'EMPTY' | 'FILE' | 'COPY'

export interface TermExportUiState {
  readonly isWorking: boolean
  // The list of the chapter is in the clipboard
  readonly copied: boolean
  readonly error: ExportError | null
}

const IDLE: TermExportUiState = { isWorking: false, copied: false, error: null }

// Export of the definitions or the flashcards of a chapter or a course, like
// TermExportViewModel.kt. Instead of the share sheet of Android, the file is
// downloaded, and the list of a chapter can be copied to be pasted in Quizlet.
export function useTermExportViewModel(userId: string, target: ExportTarget) {
  const {
    courseRepository,
    chapterRepository,
    definitionRepository,
    flashcardRepository,
    transferRepository,
  } = useAppContainer()
  const buildExport = useMemo(
    () =>
      new BuildTermExportUseCase(
        courseRepository,
        chapterRepository,
        definitionRepository,
        flashcardRepository,
      ),
    [courseRepository, chapterRepository, definitionRepository, flashcardRepository],
  )
  const [state, setState] = useState<TermExportUiState>(IDLE)

  return {
    state,
    clearMessage: () => setState(IDLE),
    // true once the file is downloaded, so the dialog can close
    download: async (kind: TransferKind, format: ExportFormat): Promise<boolean> => {
      if (state.isWorking) return false
      setState({ ...IDLE, isWorking: true })
      try {
        if (target.kind === 'chapter') {
          const file = await buildExport.chapter(userId, target.chapterId, kind, format)
          if (file === null) {
            setState({ ...IDLE, error: 'EMPTY' })
            return false
          }
          downloadFile(
            transferRepository.writeFile(file),
            `${safeFileName(file.name)}.${file.extension}`,
          )
        } else {
          const course = await buildExport.course(userId, target.courseId, kind, format)
          if (course === null) {
            setState({ ...IDLE, error: 'EMPTY' })
            return false
          }
          downloadFile(
            transferRepository.writeArchive(course.files),
            `${safeFileName(course.name)}.zip`,
          )
        }
      } catch {
        setState({ ...IDLE, error: 'FILE' })
        return false
      }
      setState(IDLE)
      return true
    },
    // The list of one chapter, as text in the clipboard
    copy: async (kind: TransferKind, format: ExportFormat) => {
      if (state.isWorking || target.kind !== 'chapter') return
      setState({ ...IDLE, isWorking: true })
      const file = await buildExport.chapter(userId, target.chapterId, kind, format)
      if (file === null) {
        setState({ ...IDLE, error: 'EMPTY' })
        return
      }
      try {
        await navigator.clipboard.writeText(file.content)
        setState({ ...IDLE, copied: true })
      } catch {
        setState({ ...IDLE, error: 'COPY' })
      }
    },
  }
}
