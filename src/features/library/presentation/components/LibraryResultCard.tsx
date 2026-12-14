import { ActionsMenu, type MenuAction } from '../../../../shared/components/ActionsMenu'
import { Button } from '../../../../shared/components/Button'
import type { ReportTarget } from '../../../moderation/domain/entities/Report'
import type { LibraryEntry } from '../../domain/entities/LibraryEntry'
import {
  ADD_LABELS,
  ADDED_LABELS,
  entryPlaceLabel,
  entrySourceLabel,
  TYPE_LABELS,
} from './libraryLabels'
import styles from './LibraryResultCard.module.css'

interface LibraryResultCardProps {
  readonly entry: LibraryEntry
  readonly alreadyAdded: boolean
  readonly enabled: boolean
  readonly onAdd: () => void
  readonly onOpenAuthor: () => void
  readonly onReport: (target: ReportTarget) => void
  readonly onBlockAuthor: () => void
}

// A shared item: kind and year, title, where it comes from, start of the
// text, author, teachers, school and promo. Same as LibraryResultCard.kt.
// The menu at the top right opens the page of the author, reports the item or
// its author, or blocks the author.
export function LibraryResultCard({
  entry,
  alreadyAdded,
  enabled,
  onAdd,
  onOpenAuthor,
  onReport,
  onBlockAuthor,
}: LibraryResultCardProps) {
  const place = entryPlaceLabel(entry)
  const source = entrySourceLabel(entry)
  const studies = [entry.school, entry.promo].filter((it) => it.trim() !== '')
  return (
    <article className={styles.card} aria-label={entry.title}>
      <div className={styles.header}>
        <p className={styles.type}>
          {TYPE_LABELS[entry.type]}
          {place && ` · ${place}`}
        </p>
        <ActionsMenu
          label={`Plus d’actions pour ${entry.title}`}
          actions={menuActions(entry, onOpenAuthor, onReport, onBlockAuthor)}
        />
      </div>
      <h2 className={styles.title}>{entry.title}</h2>
      {source && <p className={styles.secondary}>{source}</p>}
      {entry.detail !== '' && <p className={styles.detail}>{entry.detail}</p>}
      {entry.author.trim() !== '' && (
        <p className={styles.secondary}>
          <span className={styles.label}>Partagé par</span> {entry.author}
        </p>
      )}
      {entry.teachers.length > 0 && (
        <p className={styles.secondary}>
          <span className={styles.label}>Profs</span> {entry.teachers.join(', ')}
        </p>
      )}
      {studies.length > 0 && <p className={styles.secondary}>{studies.join(' · ')}</p>}
      <Button
        variant="text"
        className={styles.add}
        disabled={!enabled || alreadyAdded}
        onClick={onAdd}
      >
        {alreadyAdded ? ADDED_LABELS[entry.type] : ADD_LABELS[entry.type]}
      </Button>
    </article>
  )
}

// The author actions need their user id, missing only on very old entries
function menuActions(
  entry: LibraryEntry,
  onOpenAuthor: () => void,
  onReport: (target: ReportTarget) => void,
  onBlockAuthor: () => void,
): MenuAction[] {
  const knownAuthor = entry.ownerId.trim() !== ''
  const actions: MenuAction[] = knownAuthor
    ? [{ label: 'Voir le profil', icon: 'person', onSelect: onOpenAuthor }]
    : []
  actions.push({ label: 'Signaler ce contenu', icon: 'flag', onSelect: () => onReport('CONTENT') })
  if (knownAuthor) {
    actions.push(
      { label: 'Signaler l’auteur', icon: 'flag', onSelect: () => onReport('AUTHOR') },
      { label: 'Bloquer l’auteur', icon: 'block', onSelect: onBlockAuthor },
    )
  }
  return actions
}
