import { useEffect, useMemo, useRef, useState } from 'react'
import { useAppContainer } from '../../../../core/di/AppContainer'
import type { BlockedUser } from '../../../moderation/domain/entities/BlockedUser'
import type { ReportReason } from '../../../moderation/domain/entities/Report'
import {
  BlockAuthorUseCase,
  ObserveBlockedUsersUseCase,
  UnblockAuthorUseCase,
} from '../../../moderation/domain/usecases/BlockUseCases'
import { ReportLibraryEntryUseCase } from '../../../moderation/domain/usecases/ReportUseCases'
import type { AuthorProfile } from '../../domain/entities/AuthorProfile'
import type { FollowedUser } from '../../domain/entities/FollowedUser'
import type { LibraryEntry } from '../../domain/entities/LibraryEntry'
import type { PublicCourse } from '../../domain/entities/PublicContent'
import type { LibraryResultOf } from '../../domain/repositories/LibraryRepository'
import {
  authorReportEntry,
  getAuthorProfile,
  getSharedCourse,
} from '../../domain/usecases/AuthorUseCases'
import {
  FollowUserUseCase,
  ObserveFollowedUsersUseCase,
  UnfollowUserUseCase,
  UpdateFollowedUsernameUseCase,
} from '../../domain/usecases/FollowUseCases'
import type { LibraryMessage } from './libraryMessage'
import { useAddedSources } from './useAddedSources'
import { destinationName, useLibraryCopier, type CopyDestination } from './useLibraryCopier'

// An answer of the server with what it was asked for: an answer for another
// user or course is never shown
interface Loaded<T> {
  readonly key: string
  readonly attempt: number
  readonly result: LibraryResultOf<T>
}

// The page of a user, like AuthorViewModel.kt: what they share, read only,
// each item ready to be added to my own courses. The opened course comes from
// the address, so the browser goes back one level at a time.
export function useAuthorViewModel(userId: string, ownerId: string, courseId: string | null) {
  const container = useAppContainer()
  const { libraryRepository, reportRepository, blockRepository, followRepository } = container
  const actions = useMemo(
    () => ({
      report: new ReportLibraryEntryUseCase(reportRepository),
      observeBlocked: new ObserveBlockedUsersUseCase(blockRepository),
      block: new BlockAuthorUseCase(blockRepository, followRepository),
      unblock: new UnblockAuthorUseCase(blockRepository),
      observeFollowed: new ObserveFollowedUsersUseCase(followRepository),
      follow: new FollowUserUseCase(followRepository),
      unfollow: new UnfollowUserUseCase(followRepository),
      updateFollowed: new UpdateFollowedUsernameUseCase(followRepository),
    }),
    [reportRepository, blockRepository, followRepository],
  )
  const copier = useLibraryCopier(userId)
  const added = useAddedSources(userId)
  const [attempt, setAttempt] = useState(0)
  const [profile, setProfile] = useState<Loaded<AuthorProfile> | null>(null)
  const [course, setCourse] = useState<Loaded<PublicCourse> | null>(null)
  const [blocked, setBlocked] = useState<readonly BlockedUser[]>([])
  const [followed, setFollowed] = useState<readonly FollowedUser[]>([])
  const [isCopying, setIsCopying] = useState(false)
  const [message, setMessage] = useState<LibraryMessage | null>(null)
  const copying = useRef(false)

  useEffect(() => actions.observeBlocked.execute(userId, setBlocked), [actions, userId])
  useEffect(() => actions.observeFollowed.execute(userId, setFollowed), [actions, userId])

  useEffect(() => {
    let current = true
    void getAuthorProfile(libraryRepository, ownerId).then((result) => {
      if (!current) return
      setProfile({ key: ownerId, attempt, result })
      // The list of followed users shows the username seen last
      if (result.ok) void actions.updateFollowed.execute(userId, ownerId, result.value.username)
    })
    return () => {
      current = false
    }
  }, [libraryRepository, actions, userId, ownerId, attempt])

  useEffect(() => {
    if (courseId === null) return undefined
    let current = true
    void getSharedCourse(libraryRepository, courseId).then((result) => {
      if (current) setCourse({ key: courseId, attempt, result })
    })
    return () => {
      current = false
    }
  }, [libraryRepository, courseId, attempt])

  // Derived from the answers: nothing is reset by hand when the address changes
  const profileAnswer = profile?.key === ownerId && profile.attempt === attempt ? profile : null
  const courseAnswer =
    courseId !== null && course?.key === courseId && course.attempt === attempt ? course : null
  const authorProfile = profileAnswer?.result.ok ? profileAnswer.result.value : null

  return {
    isLoading: profileAnswer === null,
    loadFailed: profileAnswer !== null && !profileAnswer.result.ok,
    profile: authorProfile,
    // The course of the address, as the page of its author lists it: null when
    // it is no longer shared
    openedCourse: authorProfile?.courses.find((it) => it.itemId === courseId) ?? null,
    course: courseAnswer?.result.ok ? courseAnswer.result.value : null,
    courseLoading: courseId !== null && courseAnswer === null,
    courseFailed: courseAnswer !== null && !courseAnswer.result.ok,
    isBlocked: blocked.some((it) => it.userId === ownerId),
    isFollowed: followed.some((it) => it.userId === ownerId),
    added,
    copier,
    isCopying,
    message,
    retry: () => setAttempt((it) => it + 1),
    clearMessage: () => setMessage(null),
    // One copy at a time: the id of the copy, null when it failed
    copy: async (entry: LibraryEntry, destination: CopyDestination, name: string) => {
      if (copying.current) return null
      copying.current = true
      setIsCopying(true)
      setMessage(null)
      const result = await copier.copy(entry, destination, name)
      copying.current = false
      setIsCopying(false)
      setMessage(
        result.ok
          ? { kind: 'COPIED', target: destinationName(destination) }
          : { kind: 'COPY_FAILED' },
      )
      return result.ok ? result.value : null
    },
    reportAuthor: async (reason: ReportReason, comment: string) => {
      if (!authorProfile) return
      const entry = authorReportEntry(authorProfile)
      const sent = await actions.report.execute(userId, entry, 'AUTHOR', reason, comment)
      setMessage({ kind: sent ? 'REPORTED' : 'REPORT_FAILED' })
    },
    block: async () => {
      const username = authorProfile?.username ?? ''
      if (await actions.block.execute(userId, ownerId, username)) {
        setMessage({ kind: 'BLOCKED', username })
      }
    },
    toggleFollow: () => {
      if (followed.some((it) => it.userId === ownerId)) {
        void actions.unfollow.execute(userId, ownerId)
      } else {
        void actions.follow.execute(userId, ownerId, authorProfile?.username ?? '')
      }
    },
    unblock: () => {
      setMessage(null)
      void actions.unblock.execute(userId, ownerId)
    },
  }
}
