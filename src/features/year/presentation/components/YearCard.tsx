import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { toHexColor } from '../../../../core/utils/color'
import { ActionsMenu } from '../../../../shared/components/ActionsMenu'
import { periodsOf, seasonOf } from '../../domain/entities/PeriodType'
import type { StudyYear } from '../../domain/entities/StudyYear'
import styles from './YearCard.module.css'
import {
  courseCountLabel,
  periodLabel,
  SEASON_COLORS,
  SEASON_CONTENT_COLOR,
  yearLabel,
} from './yearLabels'

interface YearCardProps {
  readonly year: StudyYear
  readonly courseCounts: ReadonlyMap<number, number>
  readonly periodPath: (period: number) => string
  readonly onEdit: () => void
  readonly onDelete: () => void
}

// Colored stripe, level and number of courses of a year, then one button per
// period in the color of its season, its number of courses below. A click on
// a period opens its courses.
export function YearCard({ year, courseCounts, periodPath, onEdit, onDelete }: YearCardProps) {
  const total = [...courseCounts.values()].reduce((sum, count) => sum + count, 0)
  const label = yearLabel(year)
  return (
    <CardLayout
      title={`${label} · ${courseCountLabel(total)}`}
      color={toHexColor(year.color)}
      actions={
        <ActionsMenu
          label={`Plus d’actions pour ${label}`}
          actions={[
            { label: 'Modifier', icon: 'edit', onSelect: onEdit },
            { label: 'Supprimer', icon: 'delete', onSelect: onDelete },
          ]}
        />
      }
    >
      <div className={styles.periods}>
        {periodsOf(year.periodType).map((period) => (
          <div key={period} className={styles.period}>
            <Link
              to={periodPath(period)}
              className={styles.periodButton}
              style={{
                background: SEASON_COLORS[seasonOf(year.periodType, period)],
                color: SEASON_CONTENT_COLOR,
              }}
              aria-label={`${label} · ${periodLabel(year.periodType, period)}`}
            >
              {periodLabel(year.periodType, period)}
            </Link>
            <span className={styles.count}>{courseCountLabel(courseCounts.get(period) ?? 0)}</span>
          </div>
        ))}
      </div>
    </CardLayout>
  )
}

// The courses that belong to no year, listed after the years
export function UnplacedCard({ courseCount, to }: { courseCount: number; to: string }) {
  return (
    <Link to={to} className={styles.cardLink}>
      <CardLayout title="Sans année" color="var(--outline-variant)">
        <span className={styles.count}>{courseCountLabel(courseCount)}</span>
      </CardLayout>
    </Link>
  )
}

interface CardLayoutProps {
  readonly title: string
  readonly color: string
  readonly actions?: ReactNode
  readonly children: ReactNode
}

function CardLayout({ title, color, actions, children }: CardLayoutProps) {
  return (
    <article className={styles.card}>
      <div className={styles.stripe} style={{ background: color }} />
      <div className={styles.body}>
        <h2 className={styles.title}>{title}</h2>
        {children}
      </div>
      {actions && <div className={styles.actions}>{actions}</div>}
    </article>
  )
}
