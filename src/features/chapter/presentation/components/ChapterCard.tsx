import {
  visibilityActionIcon,
  visibilityActionLabel,
} from '../../../library/presentation/viewmodels/useVisibilityActions'
import { Link } from 'react-router'
import { chapterPath } from '../../../../navigation/routes'
import { ActionsMenu } from '../../../../shared/components/ActionsMenu'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import type { LearningProgress } from '../../../learning/domain/entities/LearningLevel'
import { isAllLearned } from '../../../learning/domain/entities/Mastery'
import type { ReviewStats } from '../../../learning/domain/usecases/reviewStats'
import { LearnedBadge } from '../../../learning/presentation/components/LearnedBadge'
import { learnedLabel } from '../../../learning/presentation/components/learnedLabel'
import { groupReviewLabel } from '../../../learning/presentation/components/levelLabels'
import { MasteryBar } from '../../../learning/presentation/components/MasteryBar'
import type { Chapter } from '../../domain/entities/Chapter'
import { chapterTitle } from '../../domain/usecases/ChapterOrder'
import styles from './ChapterCard.module.css'

interface ChapterCardProps {
  readonly chapter: Chapter
  // Shown before the title when the course numbers its chapters
  readonly number: number | undefined
  readonly progress: LearningProgress
  readonly stats: ReviewStats
  readonly teacherNames: readonly string[]
  // Thick border: the chapter is to revise for the deadline shown
  readonly highlighted: boolean
  readonly onRename: () => void
  readonly onTeachers: () => void
  readonly onToggleVisibility: () => void
  readonly onDelete: () => void
}

// The title opens the chapter. Title with a badge once everything is learned, learned definitions and
// flashcards with their bar, last review, visibility and teachers, like ChapterCard.kt.
export function ChapterCard({
  chapter,
  number,
  progress,
  stats,
  teacherNames,
  highlighted,
  onRename,
  onTeachers,
  onToggleVisibility,
  onDelete,
}: ChapterCardProps) {
  const title = chapterTitle(chapter, number)
  const learned = learnedLabel(progress, stats.flashcards)
  return (
    <article
      className={highlighted ? `${styles.card} ${styles.highlighted}` : styles.card}
      aria-label={title}
    >
      <div className={styles.body}>
        <div className={styles.heading}>
          <h2 className={styles.title}>
            <Link to={chapterPath(chapter.id)} className={styles.link}>
              {title}
            </Link>
          </h2>
          {isAllLearned(stats.mastery) && <LearnedBadge />}
        </div>
        {learned !== null && <p className={styles.line}>{learned}</p>}
        <MasteryBar mastery={stats.mastery} />
        <p className={styles.line}>{groupReviewLabel(stats.lastReviewedAt)}</p>
        <div className={styles.footer}>
          <span className={styles.line}>
            {teacherNames.length > 0 ? `Profs : ${teacherNames.join(', ')}` : ''}
          </span>
          <VisibilityLabel isShared={chapter.isShared} isPublic={chapter.isPublic} />
        </div>
      </div>
      <div className={styles.actions}>
        <ActionsMenu
          label={`Plus d’actions pour ${title}`}
          actions={[
            { label: 'Renommer', icon: 'edit', onSelect: onRename },
            { label: 'Profs', icon: 'teachers', onSelect: onTeachers },
            {
              label: visibilityActionLabel(chapter.isPublic),
              icon: visibilityActionIcon(chapter.isPublic),
              onSelect: onToggleVisibility,
            },
            { label: 'Supprimer', icon: 'delete', onSelect: onDelete },
          ]}
        />
      </div>
    </article>
  )
}
