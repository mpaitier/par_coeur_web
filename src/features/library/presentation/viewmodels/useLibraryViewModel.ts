import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppContainer, type AppContainer } from '../../../../core/di/AppContainer'
import type { BlockedUser } from '../../../moderation/domain/entities/BlockedUser'
import type { ReportReason, ReportTarget } from '../../../moderation/domain/entities/Report'
import {
  BlockAuthorUseCase,
  ObserveBlockedUsersUseCase,
} from '../../../moderation/domain/usecases/BlockUseCases'
import { ReportLibraryEntryUseCase } from '../../../moderation/domain/usecases/ReportUseCases'
import type { AuthorSummary } from '../../domain/entities/AuthorSummary'
import type { FollowedUser } from '../../domain/entities/FollowedUser'
import type { LibraryEntry, LibraryItemType } from '../../domain/entities/LibraryEntry'
import type { LibrarySearchResults } from '../../domain/entities/PublicContent'
import { searchAuthors } from '../../domain/usecases/AuthorUseCases'
import { ObserveFollowedUsersUseCase } from '../../domain/usecases/FollowUseCases'
import { arrangeLibraryResults, searchLibrary } from '../../domain/usecases/LibraryUseCases'
import type { LibraryMessage } from './libraryMessage'
import { useAddedSources } from './useAddedSources'
import { destinationName, useLibraryCopier, type CopyDestination } from './useLibraryCopier'

export interface LibraryUiState {
  readonly query: string
  readonly type: LibraryItemType
  // Searches usernames instead of items: the results open the page of a user
  readonly searchUsers: boolean
  // Hides the items the user already copied
  readonly onlyNotAdded: boolean
  // Entries of the last search and the query that found them (the field may
  // have changed since)
  readonly entries: readonly LibraryEntry[]
  readonly foundAuthors: readonly AuthorSummary[]
  readonly searchedQuery: string
  readonly relatedExpanded: boolean
  readonly isSearching: boolean
  // false until the first search: the screen explains what can be searched
  readonly hasSearched: boolean
  readonly searchFailed: boolean
  readonly isCopying: boolean
  readonly message: LibraryMessage | null
}

const INITIAL: LibraryUiState = {
  query: '',
  type: 'COURSE',
  searchUsers: false,
  onlyNotAdded: false,
  entries: [],
  foundAuthors: [],
  searchedQuery: '',
  relatedExpanded: false,
  isSearching: false,
  hasSearched: false,
  searchFailed: false,
  isCopying: false,
  message: null,
}

// The last search, kept while the site is open: coming back from the page of
// a user shows the same results, like the ViewModel kept in the back stack on
// Android. Kept per container (one for the site, a new one in each test) and
// never given to another user.
const lastSearches = new WeakMap<
  AppContainer,
  { readonly userId: string; readonly state: LibraryUiState }
>()

function restoredState(container: AppContainer, userId: string): LibraryUiState {
  const last = lastSearches.get(container)
  return last?.userId === userId
    ? { ...last.state, isSearching: false, isCopying: false, message: null }
    : INITIAL
}

// Search in what the other users shared, and copy it, like LibraryViewModel.kt
export function useLibraryViewModel(userId: string) {
  const container = useAppContainer()
  const { libraryRepository, reportRepository, blockRepository, followRepository } = container
  const actions = useMemo(
    () => ({
      report: new ReportLibraryEntryUseCase(reportRepository),
      observeBlocked: new ObserveBlockedUsersUseCase(blockRepository),
      block: new BlockAuthorUseCase(blockRepository, followRepository),
      observeFollowed: new ObserveFollowedUsersUseCase(followRepository),
    }),
    [reportRepository, blockRepository, followRepository],
  )
  const copier = useLibraryCopier(userId)
  const added = useAddedSources(userId)
  const [state, setState] = useState(() => restoredState(container, userId))
  const [blocked, setBlocked] = useState<readonly BlockedUser[]>([])
  // Shown before a search, and in the users filter while the field is empty
  const [followedUsers, setFollowedUsers] = useState<readonly FollowedUser[]>([])
  // Only the answer of the last search counts
  const searchId = useRef(0)
  const copying = useRef(false)

  useEffect(() => actions.observeBlocked.execute(userId, setBlocked), [actions, userId])
  useEffect(() => actions.observeFollowed.execute(userId, setFollowedUsers), [actions, userId])
  useEffect(() => {
    lastSearches.set(container, { userId, state })
  }, [container, userId, state])

  // Arranged again whenever the user copies or deletes something, so a copied
  // item turns into "already added" right away, and whenever an author is
  // blocked, so their items disappear at once
  const results = useMemo(
    (): LibrarySearchResults =>
      arrangeLibraryResults(
        state.entries,
        state.searchedQuery,
        added,
        state.onlyNotAdded,
        new Set(blocked.map((it) => it.userId)),
      ),
    [state.entries, state.searchedQuery, state.onlyNotAdded, added, blocked],
  )

  // Users found by their username, without those the user blocked
  const authors = useMemo(() => {
    const blockedIds = new Set(blocked.map((it) => it.userId))
    return state.foundAuthors.filter((it) => !blockedIds.has(it.ownerId))
  }, [state.foundAuthors, blocked])

  const search = async (query: string, type: LibraryItemType, users: boolean) => {
    const id = ++searchId.current
    setState((s) => ({ ...s, isSearching: true, searchFailed: false, message: null }))
    if (users) {
      const found = await searchAuthors(libraryRepository, userId, query)
      if (id !== searchId.current) return
      setState((s) => ({
        ...s,
        foundAuthors: found.ok ? found.value : [],
        isSearching: false,
        hasSearched: true,
        searchFailed: !found.ok,
      }))
      return
    }
    const result = await searchLibrary(libraryRepository, userId, query, type)
    if (id !== searchId.current) return
    setState((s) => ({
      ...s,
      entries: result.ok ? result.value : [],
      searchedQuery: query,
      relatedExpanded: false,
      isSearching: false,
      hasSearched: true,
      searchFailed: !result.ok,
    }))
  }

  // One copy at a time
  const copy = async (entry: LibraryEntry, destination: CopyDestination, name: string) => {
    if (copying.current) return null
    copying.current = true
    setState((s) => ({ ...s, isCopying: true, message: null }))
    const result = await copier.copy(entry, destination, name)
    const target = destinationName(destination)
    copying.current = false
    setState((s) => ({
      ...s,
      isCopying: false,
      message: result.ok ? { kind: 'COPIED', target } : { kind: 'COPY_FAILED' },
    }))
    return result.ok ? result.value : null
  }

  return {
    state,
    results,
    copier,
    onQueryChange: (query: string) => setState((s) => ({ ...s, query })),
    authors,
    followedUsers,
    onTypeChange: (type: LibraryItemType) => {
      setState((s) => ({ ...s, type, searchUsers: false }))
      if (state.hasSearched) void search(state.query, type, false)
    },
    onSearchUsers: () => {
      setState((s) => ({ ...s, searchUsers: true }))
      if (state.hasSearched) void search(state.query, state.type, true)
    },
    onOnlyNotAddedChange: (onlyNotAdded: boolean) => setState((s) => ({ ...s, onlyNotAdded })),
    onRelatedExpandedChange: (relatedExpanded: boolean) =>
      setState((s) => ({ ...s, relatedExpanded })),
    search: () => void search(state.query, state.type, state.searchUsers),
    // Copies the entry under name: the id of the copy, to open a copied
    // course; null when the copy failed
    copy,
    // Saved in the Firestore cache right away, sent once online
    report: async (
      entry: LibraryEntry,
      target: ReportTarget,
      reason: ReportReason,
      comment: string,
    ) => {
      const sent = await actions.report.execute(userId, entry, target, reason, comment)
      setState((s) => ({ ...s, message: { kind: sent ? 'REPORTED' : 'REPORT_FAILED' } }))
    },
    blockAuthor: async (entry: LibraryEntry) => {
      if (await actions.block.execute(userId, entry.ownerId, entry.author)) {
        setState((s) => ({ ...s, message: { kind: 'BLOCKED', username: entry.author } }))
      }
    },
  }
}
