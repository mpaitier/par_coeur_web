import type { LibraryItemType } from '../../../library/domain/entities/LibraryEntry'

// Longest comment kept with a report, checked by the Firestore rules too
export const MAX_REPORT_COMMENT_LENGTH = 500

export const REPORT_REASONS = [
  'INAPPROPRIATE',
  'HARASSMENT',
  'PERSONAL_DATA',
  'COPYRIGHT',
  'SPAM',
  'OTHER',
] as const
export type ReportReason = (typeof REPORT_REASONS)[number]

// What is reported: the shared item itself, or the user who shared it
export const REPORT_TARGETS = ['CONTENT', 'AUTHOR'] as const
export type ReportTarget = (typeof REPORT_TARGETS)[number]

// A report sent from the library, same fields as Report.kt. It keeps what the
// user saw (title, username), so it can still be understood if the item is
// changed or deleted afterwards.
export interface Report {
  readonly id: string
  readonly target: ReportTarget
  readonly reason: ReportReason
  readonly comment: string
  readonly reportedUserId: string
  readonly reportedUsername: string
  readonly itemType: LibraryItemType
  readonly itemId: string
  readonly title: string
  readonly createdAt: number
}
