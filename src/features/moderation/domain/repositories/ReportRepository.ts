import type { Report } from '../entities/Report'

// The reports sent by the signed-in user. Nobody else can read them: they are
// reviewed from the Firebase console.
export interface ReportRepository {
  addReport(userId: string, report: Report): Promise<void>
}
