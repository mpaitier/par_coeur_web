import { useState } from 'react'
import { toHexColor } from '../../../../core/utils/color'
import type { Course } from '../../../course/domain/entities/Course'
import type { DeadlineForm } from '../../../deadline/domain/entities/Deadline'
import type { ChapterChoice } from '../../../deadline/presentation/components/chapterChoices'
import { DeadlineDialog } from '../../../deadline/presentation/components/DeadlineDialog'
import styles from './CalendarDeadlineDialog.module.css'

interface CalendarDeadlineDialogProps {
  readonly courses: readonly Course[]
  readonly chaptersByCourse: ReadonlyMap<string, readonly ChapterChoice[]>
  readonly date: string
  readonly onConfirm: (courseId: string, form: DeadlineForm) => void
  readonly onDismiss: () => void
}

// New deadline from the calendar: the course is chosen first, its chapters
// are then offered. Same as CalendarDeadlineDialog.kt.
export function CalendarDeadlineDialog({
  courses,
  chaptersByCourse,
  date,
  onConfirm,
  onDismiss,
}: CalendarDeadlineDialogProps) {
  // Already chosen when there is a single course
  const [courseId, setCourseId] = useState(courses.length === 1 ? courses[0]?.id : undefined)

  return (
    <DeadlineDialog
      title="Nouvelle échéance"
      confirmLabel="Créer"
      chapters={courseId === undefined ? [] : (chaptersByCourse.get(courseId) ?? [])}
      initial={{ date }}
      canConfirm={courseId !== undefined}
      onConfirm={(form) => {
        if (courseId !== undefined) onConfirm(courseId, form)
      }}
      onDismiss={onDismiss}
      header={
        <div className={styles.courses} role="group" aria-label="Cours">
          <span className={styles.label}>Cours</span>
          {courses.length === 0 && (
            <p className={styles.hint}>Crée d’abord un cours depuis la liste des cours.</p>
          )}
          <div className={styles.chips}>
            {courses.map((course) => (
              <button
                key={course.id}
                type="button"
                className={styles.chip}
                aria-pressed={course.id === courseId}
                onClick={() => setCourseId(course.id)}
              >
                <span
                  className={styles.swatch}
                  style={{ background: toHexColor(course.color) }}
                  aria-hidden="true"
                />
                {course.name}
              </button>
            ))}
          </div>
        </div>
      }
    />
  )
}
