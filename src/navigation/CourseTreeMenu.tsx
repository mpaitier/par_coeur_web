import { useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router'
import { UNPLACED } from '../features/year/domain/entities/StudyYear'
import { Icon } from '../shared/components/Icon'
import styles from './CourseTreeMenu.module.css'
import { pathToCourse, type CourseNode, type CourseTree } from './courseTree'
import { chapterPath, coursePath, coursesPath } from './routes'

interface CourseTreeMenuProps {
  readonly tree: CourseTree
  // The course on screen, if any: the tree opens down to it
  readonly currentCourseId: string | null
  readonly onNavigate: () => void
}

// Years > periods > courses > chapters under "Cours" in the menu. Each level
// opens on its own; the periods, courses and chapters are links.
export function CourseTreeMenu({ tree, currentCourseId, onNavigate }: CourseTreeMenuProps) {
  const location = useLocation()
  // What the user opened or closed; the rest follows the current course,
  // whose year, period and chapters are open
  const [choices, setChoices] = useState<ReadonlyMap<string, boolean>>(new Map())
  const opened =
    currentCourseId === null
      ? new Set<string>()
      : new Set([...pathToCourse(tree, currentCourseId), `course:${currentCourseId}`])
  const open = { has: (key: string) => choices.get(key) ?? opened.has(key) }
  const toggle = (key: string) => setChoices((current) => new Map(current).set(key, !open.has(key)))
  const isCurrent = (to: string) => (location.pathname === to ? 'page' : undefined)

  const courseItem = (course: CourseNode) => {
    const key = `course:${course.id}`
    const to = coursePath(course.id)
    return (
      <Branch
        key={course.id}
        label={course.name}
        expanded={open.has(key)}
        onToggle={course.chapters.length > 0 ? () => toggle(key) : null}
        link={
          <Link to={to} className={styles.link} aria-current={isCurrent(to)} onClick={onNavigate}>
            {course.name}
          </Link>
        }
      >
        {course.chapters.map((chapter) => {
          const chapterTo = chapterPath(chapter.id)
          return (
            <li key={chapter.id}>
              <Link
                to={chapterTo}
                className={`${styles.link} ${styles.leaf}`}
                aria-current={isCurrent(chapterTo)}
                onClick={onNavigate}
              >
                {chapter.title}
              </Link>
            </li>
          )
        })}
      </Branch>
    )
  }

  if (tree.years.length === 0 && tree.unplaced.length === 0) {
    return <p className={styles.empty}>Aucun cours pour l’instant.</p>
  }

  return (
    <ul className={styles.tree} aria-label="Années et cours">
      {tree.years.map((year) => {
        const yearKey = `year:${year.id}`
        return (
          <Branch
            key={year.id}
            label={year.label}
            expanded={open.has(yearKey)}
            onToggle={() => toggle(yearKey)}
            link={
              <button type="button" className={styles.link} onClick={() => toggle(yearKey)}>
                {year.label}
              </button>
            }
          >
            {year.periods.map((period) => {
              const key = `period:${year.id}:${period.period}`
              const to = coursesPath({ yearId: year.id, period: period.period })
              return (
                <Branch
                  key={period.period}
                  label={`${year.label} · ${period.label}`}
                  expanded={open.has(key)}
                  onToggle={period.courses.length > 0 ? () => toggle(key) : null}
                  link={
                    <Link
                      to={to}
                      className={styles.link}
                      aria-current={isCurrent(to)}
                      onClick={onNavigate}
                    >
                      {period.label}
                    </Link>
                  }
                >
                  {period.courses.map(courseItem)}
                </Branch>
              )
            })}
          </Branch>
        )
      })}
      {tree.unplaced.length > 0 && (
        <Branch
          label="Sans année"
          expanded={open.has('unplaced')}
          onToggle={() => toggle('unplaced')}
          link={
            <Link
              to={coursesPath(UNPLACED)}
              className={styles.link}
              aria-current={isCurrent(coursesPath(UNPLACED))}
              onClick={onNavigate}
            >
              Sans année
            </Link>
          }
        >
          {tree.unplaced.map(courseItem)}
        </Branch>
      )}
    </ul>
  )
}

interface BranchProps {
  // Read by screen readers on the open/close button
  readonly label: string
  readonly link: ReactNode
  readonly expanded: boolean
  // Null when there is nothing under it: no button then
  readonly onToggle: (() => void) | null
  readonly children: ReactNode
}

function Branch({ label, link, expanded, onToggle, children }: BranchProps) {
  return (
    <li>
      <div className={styles.row}>
        {onToggle ? (
          <button
            type="button"
            className={styles.toggle}
            aria-expanded={expanded}
            aria-label={expanded ? `Replier ${label}` : `Déplier ${label}`}
            onClick={onToggle}
          >
            <Icon name={expanded ? 'expand' : 'chevron'} size={20} />
          </button>
        ) : (
          <span className={styles.spacer} />
        )}
        {link}
      </div>
      {onToggle && expanded && <ul className={styles.children}>{children}</ul>}
    </li>
  )
}
