import type { DocumentData } from 'firebase/firestore'
import { intField, textField } from '../../../../core/firebase/firestoreFields'
import type { FirestoreMapping } from '../../../../core/firebase/FirestoreListStore'
import { LIBRARY_ITEM_TYPES } from '../../../library/domain/entities/LibraryEntry'
import { REPORT_REASONS, REPORT_TARGETS, type Report } from '../../domain/entities/Report'

const oneOf = <T extends string>(values: readonly T[], value: unknown): T | null =>
  values.find((it) => it === value) ?? null

// Collection "reports": created by the user who reports, never changed
// afterwards. Same fields as ReportModel.kt, the enums stored as their names:
// the Firestore rules refuse any other field. null for a value this version
// does not know.
export const reportMapping: FirestoreMapping<Report> = {
  idOf: (report) => report.id,
  read: (id: string, data: DocumentData): Report | null => {
    const target = oneOf(REPORT_TARGETS, data.target)
    const reason = oneOf(REPORT_REASONS, data.reason)
    const itemType = oneOf(LIBRARY_ITEM_TYPES, data.itemType)
    if (!target || !reason || !itemType) return null
    return {
      id,
      target,
      reason,
      comment: textField(data.comment),
      reportedUserId: textField(data.reportedUserId),
      reportedUsername: textField(data.reportedUsername),
      itemType,
      itemId: textField(data.itemId),
      title: textField(data.title),
      createdAt: intField(data.createdAt),
    }
  },
  write: (report) => ({
    id: report.id,
    target: report.target,
    reason: report.reason,
    comment: report.comment,
    reportedUserId: report.reportedUserId,
    reportedUsername: report.reportedUsername,
    itemType: report.itemType,
    itemId: report.itemId,
    title: report.title,
    createdAt: report.createdAt,
  }),
}
