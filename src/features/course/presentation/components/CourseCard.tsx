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
import type { ReviewStats } from '../../../learning/domain/usecases/reviewStats'
import { groupReviewLabel } from '../../../learning/presentation/components/levelLabels'
import type { Course } from '../../domain/entities/Course'
import styles from './CourseCard.module.css'

interface CourseCardProps {
  readonly course: Course
  readonly progress: LearningProgress
  readonly stats: ReviewStats
  readonly nextDeadline: Deadline | undefined
  readonly today: string
  readonly onEdit: () => void
  readonly onTeachers: () => void
  readonly onMove: () => void
  readonly onToggleVisibility: () => void
  readonly onDelete: () => void
}

// The name opens the course. Colored stripe, name, learned definitions, visibility and next deadline of
// a course, like CourseCard.kt, with the flashcards learned and the last review.
export function CourseCard({
  course,
  progress,
  stats,
  nextDeadline,
  today,
  onEdit,
  onTeachers,
  onMove,
  onToggleVisibility,
  onDelete,
}: CourseCardProps) {
  return (
    <article className={styles.card} aria-label={course.name}>
      <div className={styles.stripe} style={{ background: toHexColor(course.color) }} />
      <div className={styles.body}>
        <h2 className={styles.name}>
          <Link to={coursePath(course.id)} className={styles.link}>
            {course.name}
          </Link>
        </h2>
        <p className={styles.line}>
          Définitions apprises : {progress.learned} / {progress.total}
        </p>
        {stats.flashcards.total > 0 && (
          <p className={styles.line}>
            Flashcards apprises : {stats.flashcards.learned} / {stats.flashcards.total}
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
