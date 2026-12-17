import { useId, type ReactNode } from 'react'
import { Icon } from '../../../../shared/components/Icon'
import styles from './TeacherAccordion.module.css'

interface TeacherAccordionProps {
  // Name of the teacher, or "Sans prof"
  readonly name: string
  readonly count: number
  readonly open: boolean
  readonly onToggle: () => void
  readonly children: ReactNode
}

// The chapters of one teacher in the list of a course, folded or open
export function TeacherAccordion({ name, count, open, onToggle, children }: TeacherAccordionProps) {
  const contentId = useId()
  return (
    <section className={styles.group} aria-label={name}>
      {/* Not a heading: the titles of the chapter cards are the headings of the list */}
      <div className={styles.heading}>
        <button
          type="button"
          className={styles.toggle}
          aria-expanded={open}
          aria-controls={contentId}
          onClick={onToggle}
        >
          <span className={styles.name}>{name}</span>
          <span className={styles.count}>
            {count} chapitre{count > 1 ? 's' : ''}
          </span>
          <Icon name={open ? 'collapse' : 'expand'} />
        </button>
      </div>
      <div id={contentId} className={styles.content} hidden={!open}>
        {children}
      </div>
    </section>
  )
}
