import { Button } from '../../../../shared/components/Button'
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
}

// A shared item: kind and year, title, where it comes from, start of the
// text, author, teachers, school and promo. Same as LibraryResultCard.kt.
export function LibraryResultCard({ entry, alreadyAdded, enabled, onAdd }: LibraryResultCardProps) {
  const place = entryPlaceLabel(entry)
  const source = entrySourceLabel(entry)
  const studies = [entry.school, entry.promo].filter((it) => it.trim() !== '')
  return (
    <article className={styles.card} aria-label={entry.title}>
      <p className={styles.type}>
        {TYPE_LABELS[entry.type]}
        {place && ` · ${place}`}
      </p>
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
