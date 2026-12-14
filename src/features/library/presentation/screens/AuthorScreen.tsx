import { useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router'
import { authorPath, coursePath, Routes } from '../../../../navigation/routes'
import { ActionsMenu, type MenuAction } from '../../../../shared/components/ActionsMenu'
import { Button } from '../../../../shared/components/Button'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { ReportDialog } from '../../../moderation/presentation/components/ReportDialog'
import type { AuthorProfile } from '../../domain/entities/AuthorProfile'
import type { LibraryEntry } from '../../domain/entities/LibraryEntry'
import { isAdded, type PublicChapter } from '../../domain/entities/PublicContent'
import { chapterEntry, definitionEntry, flashcardEntry } from '../../domain/usecases/AuthorUseCases'
import {
  AuthorCourseCard,
  AuthorHeader,
  SharedChapterCard,
  SharedCourseHeader,
  SharedDefinitionCard,
  SharedFlashcardCard,
  LibraryAddButton,
} from '../components/AuthorCards'
import { CopyEntryDialog } from '../components/CopyEntryDialog'
import { LibraryFeedback } from '../components/LibraryFeedback'
import { countLabel } from '../components/libraryLabels'
import { useAuthorViewModel } from '../viewmodels/useAuthorViewModel'
import styles from './AuthorScreen.module.css'

type AuthorDialog = 'REPORT' | 'BLOCK' | null

// The page of a user in three levels, like AuthorScreen.kt: their shared
// courses, the chapters of one course, then the definitions and flashcards of
// one chapter. Everything is read only; each item can be added to my own
// courses. The level is in the address: the back arrow goes up one level.
export function AuthorScreen() {
  const user = useCurrentUser()
  const ownerId = useParams().ownerId ?? ''
  const [params] = useSearchParams()
  const courseId = params.get('course')
  const chapterId = courseId === null ? null : params.get('chapter')
  const vm = useAuthorViewModel(user.id, ownerId, courseId)
  const navigate = useNavigate()
  const [copying, setCopying] = useState<LibraryEntry | null>(null)
  const [dialog, setDialog] = useState<AuthorDialog>(null)
  const { profile, course } = vm
  const chapter = course?.chapters.find((it) => it.id === chapterId) ?? null

  const title = chapter?.title ?? vm.openedCourse?.title ?? profile?.username ?? ''
  const backTo =
    chapterId !== null && courseId !== null
      ? authorPath(ownerId, courseId)
      : courseId !== null
        ? authorPath(ownerId)
        : Routes.library
  const enabled = !vm.isCopying

  return (
    <>
      <TopBar
        title={title}
        backTo={backTo}
        actions={
          profile && (
            <ActionsMenu
              label={`Plus d’actions pour ${profile.username}`}
              actions={menuActions(vm.isBlocked, setDialog, vm.unblock)}
            />
          )
        }
      />
      <main className={styles.content}>
        {vm.isCopying && <div className={styles.progress} role="progressbar" aria-label="Copie" />}
        <LibraryFeedback message={vm.message} />
        {vm.isLoading ? (
          <p className={styles.empty}>Chargement…</p>
        ) : vm.loadFailed || !profile ? (
          <div className={styles.centered}>
            <p className={styles.empty}>
              La page n’a pas pu être chargée. Vérifie ta connexion et réessaie.
            </p>
            <Button onClick={vm.retry}>Réessayer</Button>
          </div>
        ) : vm.isBlocked ? (
          <div className={styles.centered}>
            <p className={styles.empty}>
              Tu as bloqué {profile.username}. Ses contenus restent masqués tant que tu ne le
              débloques pas.
            </p>
            <Button onClick={vm.unblock}>Débloquer</Button>
          </div>
        ) : courseId === null ? (
          <ProfileLevel
            profile={profile}
            isFollowed={vm.isFollowed}
            onFollowChange={vm.toggleFollow}
            hasCopy={(entry) => isAdded(vm.added, entry)}
            enabled={enabled}
            onAdd={setCopying}
          />
        ) : vm.courseFailed || (!vm.courseLoading && !vm.openedCourse) ? (
          <p className={styles.empty}>Ce cours n’est plus partagé.</p>
        ) : !course || !vm.openedCourse ? (
          <p className={styles.empty}>Chargement…</p>
        ) : chapterId === null || !chapter ? (
          <>
            <SharedCourseHeader
              entry={vm.openedCourse}
              chapterCount={course.chapters.length}
              alreadyAdded={isAdded(vm.added, vm.openedCourse)}
              enabled={enabled}
              onAdd={() => setCopying(vm.openedCourse)}
            />
            {course.chapters.map((it, index) => {
              const entry = chapterEntry(it, profile)
              return (
                <SharedChapterCard
                  key={it.id}
                  chapter={it}
                  title={course.numberedChapters ? `${index + 1}. ${it.title}` : it.title}
                  to={authorPath(ownerId, courseId, it.id)}
                  alreadyAdded={isAdded(vm.added, entry)}
                  enabled={enabled}
                  onAdd={() => setCopying(entry)}
                />
              )
            })}
          </>
        ) : (
          <ChapterLevel
            key={chapter.id}
            chapter={chapter}
            profile={profile}
            hasCopy={(entry) => isAdded(vm.added, entry)}
            enabled={enabled}
            onAdd={setCopying}
          />
        )}
      </main>

      {copying && (
        <CopyEntryDialog
          entry={copying}
          copier={vm.copier}
          onConfirm={(destination, name) => {
            const entry = copying
            setCopying(null)
            void vm.copy(entry, destination, name).then((copyId) => {
              // A copied course opens right away
              if (copyId && destination.kind === 'PLACE') void navigate(coursePath(copyId))
            })
          }}
          onDismiss={() => setCopying(null)}
        />
      )}
      {dialog === 'REPORT' && profile && (
        <ReportDialog
          target="AUTHOR"
          subject={profile.username}
          onConfirm={(reason, comment) => {
            setDialog(null)
            void vm.reportAuthor(reason, comment)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog === 'BLOCK' && profile && (
        <ConfirmDialog
          title={`Bloquer ${profile.username} ?`}
          message="Ses cours, chapitres, définitions et flashcards n’apparaîtront plus dans tes recherches. Il n’est pas prévenu, et tu peux le débloquer quand tu veux dans les paramètres, onglet Aide, partie Confidentialité."
          confirmLabel="Bloquer"
          onConfirm={() => {
            setDialog(null)
            void vm.block()
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
    </>
  )
}

// Report or block the user, or unblock them
function menuActions(
  isBlocked: boolean,
  open: (dialog: AuthorDialog) => void,
  unblock: () => void,
): MenuAction[] {
  return [
    { label: 'Signaler l’auteur', icon: 'flag', onSelect: () => open('REPORT') },
    isBlocked
      ? { label: 'Débloquer', icon: 'block', onSelect: unblock }
      : { label: 'Bloquer l’auteur', icon: 'block', onSelect: () => open('BLOCK') },
  ]
}

function ProfileLevel({
  profile,
  isFollowed,
  onFollowChange,
  hasCopy,
  enabled,
  onAdd,
}: {
  readonly profile: AuthorProfile
  readonly isFollowed: boolean
  readonly onFollowChange: () => void
  readonly hasCopy: (entry: LibraryEntry) => boolean
  readonly enabled: boolean
  readonly onAdd: (entry: LibraryEntry) => void
}) {
  return (
    <>
      <AuthorHeader profile={profile} isFollowed={isFollowed} onFollowChange={onFollowChange} />
      {profile.courses.length === 0 && (
        <p className={styles.empty}>Cet utilisateur ne partage rien pour le moment.</p>
      )}
      {profile.courses.map((entry) => (
        <AuthorCourseCard
          key={entry.id}
          entry={entry}
          to={authorPath(profile.ownerId, entry.itemId)}
          alreadyAdded={hasCopy(entry)}
          enabled={enabled}
          onAdd={() => onAdd(entry)}
        />
      ))}
    </>
  )
}

// The definitions or the flashcards of a chapter, one tab at a time: the
// flashcards come first when there is no definition
function ChapterLevel({
  chapter,
  profile,
  hasCopy,
  enabled,
  onAdd,
}: {
  readonly chapter: PublicChapter
  readonly profile: AuthorProfile
  readonly hasCopy: (entry: LibraryEntry) => boolean
  readonly enabled: boolean
  readonly onAdd: (entry: LibraryEntry) => void
}) {
  const [showFlashcards, setShowFlashcards] = useState(chapter.definitions.length === 0)
  const entry = chapterEntry(chapter, profile)
  return (
    <>
      <div className={styles.tabs}>
        <div role="radiogroup" aria-label="Contenu du chapitre" className={styles.chips}>
          <button
            type="button"
            role="radio"
            aria-checked={!showFlashcards}
            className={styles.chip}
            onClick={() => setShowFlashcards(false)}
          >
            {countLabel('DEFINITION', chapter.definitions.length)}
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={showFlashcards}
            className={styles.chip}
            onClick={() => setShowFlashcards(true)}
          >
            {countLabel('FLASHCARD', chapter.flashcards.length)}
          </button>
        </div>
        <LibraryAddButton
          type="CHAPTER"
          alreadyAdded={hasCopy(entry)}
          enabled={enabled}
          onClick={() => onAdd(entry)}
        />
      </div>
      {showFlashcards
        ? chapter.flashcards.map((it) => {
            const flashcard = flashcardEntry(it, profile)
            return (
              <SharedFlashcardCard
                key={it.id}
                flashcard={it}
                alreadyAdded={hasCopy(flashcard)}
                enabled={enabled}
                onAdd={() => onAdd(flashcard)}
              />
            )
          })
        : chapter.definitions.map((it) => {
            const definition = definitionEntry(it, profile)
            return (
              <SharedDefinitionCard
                key={it.id}
                definition={it}
                alreadyAdded={hasCopy(definition)}
                enabled={enabled}
                onAdd={() => onAdd(definition)}
              />
            )
          })}
    </>
  )
}
