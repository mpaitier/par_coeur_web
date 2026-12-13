import { InMemoryListStore } from '../../../core/storage/InMemoryListStore'
import { testLibraryEntry } from '../../../test/builders'
import { ReportRepositoryImpl } from '../data/repositories/ReportRepositoryImpl'
import type { Report } from './entities/Report'
import { canSendReport, ReportLibraryEntryUseCase } from './usecases/ReportUseCases'

const setup = () => {
  const store = new InMemoryListStore<Report>()
  const useCase = new ReportLibraryEntryUseCase(
    new ReportRepositoryImpl(store),
    () => 'report-1',
    () => 42,
  )
  return { store, useCase }
}

const lucieEntry = testLibraryEntry({ ownerId: 'lucie', author: 'Lucie', title: 'Électronique' })

test('a report keeps what the user saw, with the comment trimmed and cut', async () => {
  const { store, useCase } = setup()
  const sent = await useCase.execute(
    'user-1',
    lucieEntry,
    'CONTENT',
    'SPAM',
    `  ${'a'.repeat(600)} `,
  )
  expect(sent).toBe(true)
  expect(await store.getAll('user-1')).toEqual([
    {
      id: 'report-1',
      target: 'CONTENT',
      reason: 'SPAM',
      comment: 'a'.repeat(500),
      reportedUserId: 'lucie',
      reportedUsername: 'Lucie',
      itemType: 'COURSE',
      itemId: 'course-1',
      title: 'Électronique',
      createdAt: 42,
    },
  ])
})

test('OTHER needs a comment', async () => {
  const { store, useCase } = setup()
  expect(await useCase.execute('user-1', lucieEntry, 'CONTENT', 'OTHER', '   ')).toBe(false)
  expect(await useCase.execute('user-1', lucieEntry, 'CONTENT', 'OTHER', 'Faux')).toBe(true)
  expect(await store.getAll('user-1')).toHaveLength(1)
  expect(canSendReport(null, 'Faux')).toBe(false)
  expect(canSendReport('OTHER', '')).toBe(false)
  expect(canSendReport('SPAM', '')).toBe(true)
})

test('an author without user id cannot be reported, the content still can', async () => {
  const { store, useCase } = setup()
  const oldEntry = testLibraryEntry({ ownerId: '' })
  expect(await useCase.execute('user-1', oldEntry, 'AUTHOR', 'SPAM', '')).toBe(false)
  expect(await useCase.execute('user-1', oldEntry, 'CONTENT', 'SPAM', '')).toBe(true)
  expect(await store.getAll('user-1')).toHaveLength(1)
})
