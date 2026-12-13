import type { Report } from '../domain/entities/Report'
import { reportMapping } from './models/ReportModel'

const report: Report = {
  id: 'report-1',
  target: 'AUTHOR',
  reason: 'COPYRIGHT',
  comment: 'Pages du manuel',
  reportedUserId: 'lucie',
  reportedUsername: 'Lucie',
  itemType: 'DEFINITION',
  itemId: 'dop',
  title: 'Dopage',
  createdAt: 42,
}

test('a report writes only the fields the Firestore rules accept', () => {
  // ownerId is added by the store
  expect(Object.keys(reportMapping.write(report)).sort()).toEqual(
    [
      'id',
      'target',
      'reason',
      'comment',
      'reportedUserId',
      'reportedUsername',
      'itemType',
      'itemId',
      'title',
      'createdAt',
    ].sort(),
  )
  expect(reportMapping.read(report.id, reportMapping.write(report))).toEqual(report)
})

test('a reason this version does not know is skipped', () => {
  expect(reportMapping.read('r', { ...reportMapping.write(report), reason: 'NEW' })).toBeNull()
})
