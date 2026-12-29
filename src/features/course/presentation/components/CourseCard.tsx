import {
  visibilityActionIcon,
  visibilityActionLabel,
} from '../../../library/presentation/viewmodels/useVisibilityActions'
import { Link } from 'react-router'
import { coursePath } from '../../../../navigation/routes'
import { toHexColor } from '../../../../core/utils/color'
import { countdownLabel } from '../../../../core/utils/dates'
import { ActionsMenu } from '../../../../shared/components/ActionsMenu'
import { VisibilityLabel } from '../../../../shared/components/VisibilityLabel'
import type { Deadline } from '../../../deadline/domain/entities/Deadline'
import type { LearningProgress } from '../../../learning/domain/entities/LearningLevel'
import { isAllLearned } from '../../../learning/domain/entities/Mastery'
import type { ReviewStats } from '../../../learning/domain/usecases/reviewStats'
import { LearnedBadge } from '../../../learning/presentation/components/LearnedBadge'
import { learnedLabel } from '../../../learning/presentation/components/learnedLabel'
import { groupReviewLabel } from '../../../learning/presentation/components/levelLabels'
import { MasteryBar } from '../../../learning/presentation/components/MasteryBar'
import type { Course } from '../../domain/entities/Course'
import styles from './CourseCard.module.css'

interface CourseCardProps {
  readonly course: Course
  readonly progress: LearningProgress
  readonly stats: ReviewStats
  // Chapters fully learned, out of those with something to learn
  readonly learnedChapters: LearningProgress
  readonly nextDeadline: Deadline | undefined
  readonly today: string
  readonly onEdit: () => void
  readonly onTeachers: () => void
  readonly onMove: () => void
  readonly onToggleVisibility: () => void
  readonly onDelete: () => void
}

// The name opens the course. Colored stripe, name with a badge once everything is learned, learned
// definitions, flashcards and chapters with their bar, last review, visibility, teachers and next
// deadline, like CourseCard.kt.
export function CourseCard({
  course,
  progress,
  stats,
  learnedChapters,
  nextDeadline,
  today,
  onEdit,
  onTeachers,
  onMove,
  onToggleVisibility,
  onDelete,
}: CourseCardProps) {
  const learned = learnedLabel(progress, stats.flashcards)
  return (
    <article className={styles.card} aria-label={course.name}>
      <div className={styles.stripe} style={{ background: toHexColor(course.color) }} />
      <div className={styles.body}>
        <div className={styles.heading}>
          <h2 className={styles.name}>
            <Link to={coursePath(course.id)} className={styles.link}>
              {course.name}
            </Link>
          </h2>
          {isAllLearned(stats.mastery) && <LearnedBadge />}
        </div>
        {learned !== null && <p className={styles.line}>{learned}</p>}
        <MasteryBar mastery={stats.mastery} />
        {learnedChapters.total > 0 && (
          <p className={styles.line}>
            {learnedChapters.learned} / {learnedChapters.total}{' '}
            {learnedChapters.total > 1 ? 'chapitres appris' : 'chapitre appris'}
          </p>
        )}
        <div className={styles.reviewRow}>
          <p className={styles.line}>{groupReviewLabel(stats.lastReviewedAt)}</p>
          <VisibilityLabel isShared={course.isPublic} isPublic={course.isPublic} />
        </div>
        {course.teachers.length > 0 && (
          <p className={styles.line}>Profs : {course.teachers.map((it) => it.name).join(', ')}</p>
        )}
        {nextDeadline && (
          <p className={styles.deadline}>
            <span className={styles.deadlineTitle}>{nextDeadline.title}</span>
            <span className={styles.countdown}>{countdownLabel(nextDeadline.date, today)}</span>
          </p>
        )}
      </div>
      <div className={styles.actions}>
        <ActionsMenu
          label={`Plus d’actions pour ${course.name}`}
          actions={[
            { label: 'Modifier', icon: 'edit', onSelect: onEdit },
            { label: 'Profs', icon: 'teachers', onSelect: onTeachers },
            { label: 'Déplacer', icon: 'move', onSelect: onMove },
            {
              label: visibilityActionLabel(course.isPublic),
              icon: visibilityActionIcon(course.isPublic),
              onSelect: onToggleVisibility,
            },
            { label: 'Supprimer', icon: 'delete', onSelect: onDelete },
          ]}
        />
      </div>
    </article>
  )
}
