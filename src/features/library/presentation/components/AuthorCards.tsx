import { Link } from 'react-router'
import { markdownToPlainText } from '../../../../core/markdown/markdown'
import { Button } from '../../../../shared/components/Button'
import { Icon } from '../../../../shared/components/Icon'
import { MarkdownText } from '../../../../shared/components/markdown/MarkdownText'
import { ImageGallery } from '../../../image/presentation/components/ImageGallery'
import type { AuthorProfile } from '../../domain/entities/AuthorProfile'
import type { AuthorSummary } from '../../domain/entities/AuthorSummary'
import {
  LIBRARY_ITEM_TYPES,
  type LibraryEntry,
  type LibraryItemType,
} from '../../domain/entities/LibraryEntry'
import type {
  PublicChapter,
  PublicDefinition,
  PublicFlashcard,
} from '../../domain/entities/PublicContent'
import styles from './AuthorCards.module.css'
import { ADD_LABELS, ADDED_LABELS, countLabel, entryPlaceLabel } from './libraryLabels'

// "Add to my courses", or a disabled "already added" once the user has a copy.
// Same as LibraryAddButton.kt.
export function LibraryAddButton({
  type,
  alreadyAdded,
  enabled,
  onClick,
}: {
  readonly type: LibraryItemType
  readonly alreadyAdded: boolean
  readonly enabled: boolean
  readonly onClick: () => void
}) {
  return (
    <Button
      variant="text"
      className={styles.add}
      disabled={!enabled || alreadyAdded}
      onClick={onClick}
    >
      {alreadyAdded ? ADDED_LABELS[type] : ADD_LABELS[type]}
    </Button>
  )
}

const studiesOf = (it: { readonly school: string; readonly promo: string }) =>
  [it.school, it.promo].filter((part) => part.trim() !== '').join(' · ')

// Username, school and promo of a user, how much they share, and the button
// to follow them
export function AuthorHeader({
  profile,
  isFollowed,
  onFollowChange,
}: {
  readonly profile: AuthorProfile
  readonly isFollowed: boolean
  readonly onFollowChange: () => void
}) {
  const studies = studiesOf(profile)
  const counts = LIBRARY_ITEM_TYPES.filter((type) => profile.counts[type] > 0)
    .map((type) => countLabel(type, profile.counts[type]))
    .join(' · ')
  return (
    <section className={styles.header} aria-label="Profil">
      <p className={styles.username}>
        <Icon name="person" />
        {profile.username.trim() === '' ? 'Auteur sans nom d’utilisateur' : profile.username}
      </p>
      {studies !== '' && <p className={styles.secondary}>{studies}</p>}
      {counts !== '' && <p className={styles.counts}>{counts}</p>}
      {isFollowed ? (
        <Button
          variant="outlined"
          className={styles.follow}
          aria-pressed="true"
          onClick={onFollowChange}
        >
          <Icon name="check" size={18} />
          Suivi
        </Button>
      ) : (
        <Button className={styles.follow} aria-pressed="false" onClick={onFollowChange}>
          Suivre
        </Button>
      )}
    </section>
  )
}

// A user found in the library search, or followed: opens their page
export function AuthorResultCard({
  author,
  to,
}: {
  readonly author: Pick<AuthorSummary, 'username' | 'school' | 'promo'>
  readonly to: string
}) {
  const studies = studiesOf(author)
  return (
    <Link to={to} className={styles.authorCard}>
      <Icon name="person" />
      <span className={styles.authorText}>
        <span className={styles.authorName}>{author.username}</span>
        {studies !== '' && <span className={styles.secondary}>{studies}</span>}
      </span>
    </Link>
  )
}

function TeachersRow({ teachers }: { readonly teachers: readonly string[] }) {
  if (teachers.length === 0) return null
  return (
    <p className={styles.secondary}>
      <span className={styles.label}>Profs</span> {teachers.join(', ')}
    </p>
  )
}

// A shared course on the page of its author: its title opens its chapters
export function AuthorCourseCard({
  entry,
  to,
  alreadyAdded,
  enabled,
  onAdd,
}: {
  readonly entry: LibraryEntry
  readonly to: string
  readonly alreadyAdded: boolean
  readonly enabled: boolean
  readonly onAdd: () => void
}) {
  const place = entryPlaceLabel(entry)
  return (
    <article className={styles.card} aria-label={entry.title}>
      {place && <p className={styles.place}>{place}</p>}
      <h2 className={styles.title}>
        <Link to={to} className={styles.open}>
          {entry.title}
          <Icon name="chevron" size={20} />
        </Link>
      </h2>
      <TeachersRow teachers={entry.teachers} />
      <LibraryAddButton
        type="COURSE"
        alreadyAdded={alreadyAdded}
        enabled={enabled}
        onClick={onAdd}
      />
    </article>
  )
}

// The course read on the page, above its chapters
export function SharedCourseHeader({
  entry,
  chapterCount,
  alreadyAdded,
  enabled,
  onAdd,
}: {
  readonly entry: LibraryEntry
  readonly chapterCount: number
  readonly alreadyAdded: boolean
  readonly enabled: boolean
  readonly onAdd: () => void
}) {
  const place = entryPlaceLabel(entry)
  return (
    <section className={styles.header} aria-label="Cours">
      {place && <p className={styles.place}>{place}</p>}
      <TeachersRow teachers={entry.teachers} />
      <p className={styles.counts}>{countLabel('CHAPTER', chapterCount)}</p>
      <LibraryAddButton
        type="COURSE"
        alreadyAdded={alreadyAdded}
        enabled={enabled}
        onClick={onAdd}
      />
    </section>
  )
}

// "12 définitions · 4 flashcards", or a word for a chapter with nothing shared
const chapterContentLabel = (chapter: PublicChapter): string => {
  const parts = [
    chapter.definitions.length > 0 ? countLabel('DEFINITION', chapter.definitions.length) : null,
    chapter.flashcards.length > 0 ? countLabel('FLASHCARD', chapter.flashcards.length) : null,
  ].filter((it) => it !== null)
  return parts.length === 0 ? 'Rien de partagé dans ce chapitre' : parts.join(' · ')
}

// A chapter of the course read on the page: its title opens its definitions
// and flashcards
export function SharedChapterCard({
  chapter,
  title,
  to,
  alreadyAdded,
  enabled,
  onAdd,
}: {
  readonly chapter: PublicChapter
  // With its number when the course numbers its chapters
  readonly title: string
  readonly to: string
  readonly alreadyAdded: boolean
  readonly enabled: boolean
  readonly onAdd: () => void
}) {
  return (
    <article className={styles.card} aria-label={title}>
      <h2 className={styles.title}>
        <Link to={to} className={styles.open}>
          {title}
          <Icon name="chevron" size={20} />
        </Link>
      </h2>
      <p className={styles.secondary}>{chapterContentLabel(chapter)}</p>
      <LibraryAddButton
        type="CHAPTER"
        alreadyAdded={alreadyAdded}
        enabled={enabled}
        onClick={onAdd}
      />
    </article>
  )
}

// A shared definition, read in full
export function SharedDefinitionCard({
  definition,
  alreadyAdded,
  enabled,
  onAdd,
}: {
  readonly definition: PublicDefinition
  readonly alreadyAdded: boolean
  readonly enabled: boolean
  readonly onAdd: () => void
}) {
  return (
    <article className={styles.card} aria-label={definition.term}>
      <h2 className={styles.title}>{definition.term}</h2>
      <MarkdownText markdown={definition.content} className={styles.text} />
      <ImageGallery images={definition.images} />
      <LibraryAddButton
        type="DEFINITION"
        alreadyAdded={alreadyAdded}
        enabled={enabled}
        onClick={onAdd}
      />
    </article>
  )
}

// A shared flashcard, question and answer shown together
export function SharedFlashcardCard({
  flashcard,
  alreadyAdded,
  enabled,
  onAdd,
}: {
  readonly flashcard: PublicFlashcard
  readonly alreadyAdded: boolean
  readonly enabled: boolean
  readonly onAdd: () => void
}) {
  return (
    <article className={styles.card} aria-label={markdownToPlainText(flashcard.question)}>
      <p className={styles.place}>Question</p>
      <div role="heading" aria-level={2} className={styles.title}>
        <MarkdownText markdown={flashcard.question} />
      </div>
      <ImageGallery images={flashcard.images} />
      <hr className={styles.divider} />
      <p className={styles.place}>Réponse</p>
      <MarkdownText markdown={flashcard.answer} className={styles.text} />
      <LibraryAddButton
        type="FLASHCARD"
        alreadyAdded={alreadyAdded}
        enabled={enabled}
        onClick={onAdd}
      />
    </article>
  )
}
