import { InMemoryListStore } from '../../../core/storage/InMemoryListStore'
import { testLibraryEntry } from '../../../test/builders'
import { arrangeLibraryResults } from '../../library/domain/usecases/LibraryUseCases'
import { libraryKeywords } from '../../library/domain/usecases/libraryKeywords'
import { FollowRepositoryImpl } from '../../library/data/repositories/FollowRepositoryImpl'
import type { FollowedUser } from '../../library/domain/entities/FollowedUser'
import { BlockRepositoryImpl } from '../data/repositories/BlockRepositoryImpl'
import type { BlockedUser } from './entities/BlockedUser'
import {
  BlockAuthorUseCase,
  ObserveBlockedUsersUseCase,
  UnblockAuthorUseCase,
} from './usecases/BlockUseCases'

const setup = () => {
  const store = new InMemoryListStore<BlockedUser>()
  const repository = new BlockRepositoryImpl(store)
  const follows = new FollowRepositoryImpl(new InMemoryListStore<FollowedUser>())
  let id = 0
  return {
    store,
    follows,
    block: new BlockAuthorUseCase(
      repository,
      follows,
      () => `block-${++id}`,
      () => 42,
    ),
    unblock: new UnblockAuthorUseCase(repository),
    observe: new ObserveBlockedUsersUseCase(repository),
  }
}

test('an author is blocked once, and unblocked', async () => {
  const { store, block, unblock } = setup()
  expect(await block.execute('user-1', 'lucie', 'Lucie')).toBe(true)
  expect(await block.execute('user-1', 'lucie', 'Lucie')).toBe(true)
  expect(await store.getAll('user-1')).toEqual([
    { id: 'block-1', userId: 'lucie', username: 'Lucie', blockedAt: 42 },
  ])
  await unblock.execute('user-1', 'lucie')
  expect(await store.getAll('user-1')).toEqual([])
})

test('blocking someone stops following them', async () => {
  const { block, follows } = setup()
  await follows.addFollow('user-1', { id: 'f', userId: 'lucie', username: 'Lucie', followedAt: 1 })
  await block.execute('user-1', 'lucie', 'Lucie')
  const followed: string[][] = []
  follows.observeFollowedUsers('user-1', (users) => followed.push(users.map((it) => it.userId)))
  expect(followed).toEqual([[]])
})

test('an author without user id cannot be blocked', async () => {
  const { store, block } = setup()
  expect(await block.execute('user-1', '', 'Lucie')).toBe(false)
  expect(await store.getAll('user-1')).toEqual([])
})

test('the blocked authors are listed by username, case ignored', async () => {
  const { block, observe } = setup()
  await block.execute('user-1', 'z', 'zoé')
  await block.execute('user-1', 'a', 'Albert')
  await block.execute('user-1', 'e', 'Émile')
  const names: string[][] = []
  observe.execute('user-1', (users) => names.push(users.map((it) => it.username)))
  expect(names).toEqual([['Albert', 'Émile', 'zoé']])
})

test('the items of a blocked author leave the results', () => {
  const entry = (id: string, ownerId: string) =>
    testLibraryEntry({ id, ownerId, title: id, keywords: libraryKeywords([id]) })
  const results = arrangeLibraryResults(
    [entry('semi-a', 'lucie'), entry('semi-b', 'paul')],
    'semi',
    {
      courseIds: new Set(),
      chapterIds: new Set(),
      definitionIds: new Set(),
      flashcardIds: new Set(),
    },
    false,
    new Set(['lucie']),
  )
  expect(results.direct.map((it) => it.entry.id)).toEqual(['semi-b'])
})
