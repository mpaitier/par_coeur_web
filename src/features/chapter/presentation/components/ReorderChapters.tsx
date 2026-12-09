import { Button } from '../../../../shared/components/Button'
import type { Chapter } from '../../domain/entities/Chapter'
import { chapterTitle } from '../../domain/usecases/ChapterOrder'
import styles from './ReorderChapters.module.css'

interface ReorderChaptersProps {
  readonly chapters: readonly Chapter[]
  readonly onMove: (id: string, offset: -1 | 1) => void
  readonly onConfirm: () => void
  readonly onCancel: () => void
}

// Order of the chapters, shown before sorting by number: each chapter moves
// up or down, its number follows its place
export function ReorderChapters({ chapters, onMove, onConfirm, onCancel }: ReorderChaptersProps) {
  return (
    <section className={styles.panel} aria-label="Ordre des chapitres">
      <h2 className={styles.heading}>Ordre des chapitres</h2>
      <ol className={styles.list}>
        {chapters.map((chapter, index) => (
          <li key={chapter.id} className={styles.row}>
            <span className={styles.title}>{chapterTitle(chapter, index + 1)}</span>
            <button
              type="button"
              className={styles.move}
              aria-label={`Monter ${chapter.title}`}
              disabled={index === 0}
              onClick={() => onMove(chapter.id, -1)}
            >
              ↑
            </button>
            <button
              type="button"
              className={styles.move}
              aria-label={`Descendre ${chapter.title}`}
              disabled={index === chapters.length - 1}
              onClick={() => onMove(chapter.id, 1)}
            >
              ↓
            </button>
          </li>
        ))}
      </ol>
      <div className={styles.actions}>
        <Button variant="text" onClick={onCancel}>
          Annuler
        </Button>
        <Button onClick={onConfirm}>Valider</Button>
      </div>
    </section>
  )
}
