import type { LibraryEntry } from '../../../library/domain/entities/LibraryEntry'
import { MAX_REPORT_COMMENT_LENGTH, type ReportReason, type ReportTarget } from '../entities/Report'
import type { ReportRepository } from '../repositories/ReportRepository'

// The comment is optional, except for the reason OTHER where it is the only
// explanation
export const canSendReport = (reason: ReportReason | null, comment: string): boolean =>
  reason !== null && (reason !== 'OTHER' || comment.trim() !== '')

// Reports a library result or its author. false when the report is refused
// (OTHER without a comment, author unknown). Same as ReportLibraryEntryUseCase.kt.
export class ReportLibraryEntryUseCase {
  readonly #repository: ReportRepository
  readonly #newId: () => string
  readonly #clock: () => number

  constructor(
    repository: ReportRepository,
    newId: () => string = () => crypto.randomUUID(),
    clock: () => number = Date.now,
  ) {
    this.#repository = repository
    this.#newId = newId
    this.#clock = clock
  }

  async execute(
    userId: string,
    entry: LibraryEntry,
    target: ReportTarget,
    reason: ReportReason,
    comment: string,
  ): Promise<boolean> {
    const trimmed = comment.trim().slice(0, MAX_REPORT_COMMENT_LENGTH)
    if (!canSendReport(reason, trimmed)) return false
    if (target === 'AUTHOR' && entry.ownerId.trim() === '') return false
    await this.#repository.addReport(userId, {
      id: this.#newId(),
      target,
      reason,
      comment: trimmed,
      reportedUserId: entry.ownerId,
      reportedUsername: entry.author,
      itemType: entry.type,
      itemId: entry.itemId,
      title: entry.title,
      createdAt: this.#clock(),
    })
    return true
  }
}
