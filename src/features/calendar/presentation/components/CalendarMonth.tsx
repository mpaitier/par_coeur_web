import { memo } from 'react'
import { isLightColor, toHexColor } from '../../../../core/utils/color'
import { fullDateLabel } from '../../../../core/utils/dates'
import { monthGrid, monthTitle } from '../../../../core/utils/monthGrid'
import type { DeadlineDetails } from '../../../deadline/domain/entities/Deadline'
import styles from './CalendarMonth.module.css'

interface CalendarMonthProps {
  readonly month: string
  readonly today: string
  readonly deadlinesByDate: ReadonlyMap<string, readonly DeadlineDetails[]>
  readonly onDayClick: (date: string) => void
}

const dayLabel = (date: string, count: number): string =>
  count === 0
    ? fullDateLabel(date)
    : `${fullDateLabel(date)}, ${count} échéance${count > 1 ? 's' : ''}`

// One month of the calendar. A day with deadlines takes the colors of their
// courses, one band per course; past days are greyed out and today is
// outlined. Same as MonthSection and DayCell in CalendarList.kt.
export const CalendarMonth = memo(function CalendarMonth({
  month,
  today,
  deadlinesByDate,
  onDayClick,
}: CalendarMonthProps) {
  const title = monthTitle(month)
  return (
    <section className={styles.month} aria-label={title} data-month={month}>
      <h2 className={styles.title}>{title}</h2>
      <div className={styles.grid}>
        {monthGrid(month).map((date, index) => {
          if (date === null) return <span key={`blank-${index}`} aria-hidden="true" />
          const deadlines = deadlinesByDate.get(date) ?? []
          const colors = [...new Set(deadlines.map((it) => it.course.color))]
          const isPast = date < today
          const classes = [
            styles.day,
            isPast ? styles.past : '',
            date === today ? styles.today : '',
            colors.length > 0 ? styles.busy : '',
          ]
          const first = colors[0]
          return (
            <button
              key={date}
              type="button"
              className={classes.filter(Boolean).join(' ')}
              aria-label={dayLabel(date, deadlines.length)}
              aria-current={date === today ? 'date' : undefined}
              // A past day without deadline has nothing to show or create
              disabled={isPast && deadlines.length === 0}
              onClick={() => onDayClick(date)}
              style={
                first === undefined ? undefined : { color: isLightColor(first) ? '#000' : '#fff' }
              }
            >
              {colors.length > 0 && (
                <span className={styles.bands} aria-hidden="true">
                  {colors.map((color) => (
                    <span key={color} style={{ background: toHexColor(color) }} />
                  ))}
                </span>
              )}
              <span className={styles.number}>{Number(date.slice(8))}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
})
