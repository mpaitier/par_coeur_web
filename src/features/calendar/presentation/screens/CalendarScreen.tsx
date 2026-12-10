import { useCallback, useEffect, useRef, useState } from 'react'
import { addDays } from '../../../../core/utils/dates'
import { WEEK_DAY_NAMES, WEEK_DAYS } from '../../../../core/utils/monthGrid'
import { MainMenu } from '../../../../navigation/MainMenu'
import { Fab } from '../../../../shared/components/Fab'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { DeadlineDialog } from '../../../deadline/presentation/components/DeadlineDialog'
import { DEFAULT_DAYS_AHEAD } from '../../../deadline/domain/entities/Deadline'
import { CalendarDeadlineDialog } from '../components/CalendarDeadlineDialog'
import { CalendarMonth } from '../components/CalendarMonth'
import { DayDeadlinesDialog } from '../components/DayDeadlinesDialog'
import { useCalendarViewModel } from '../viewmodels/useCalendarViewModel'
import styles from './CalendarScreen.module.css'

type DialogState =
  | { readonly kind: 'day'; readonly date: string }
  | { readonly kind: 'add'; readonly date: string }
  | { readonly kind: 'edit'; readonly id: string }

// Deadlines of every course, month by month, like CalendarScreen.kt. The
// page opens on the current month; a day with deadlines shows them, a free
// day to come creates one on that date.
export function CalendarScreen() {
  const user = useCurrentUser()
  const vm = useCalendarViewModel(user.id)
  const [dialog, setDialog] = useState<DialogState | null>(null)
  const list = useRef<HTMLDivElement>(null)
  const { state, today } = vm
  const ready = state.status === 'READY'
  const deadlinesByDate = ready ? state.deadlinesByDate : undefined

  // Once the months are known, scroll to the current one
  const currentMonth = ready ? state.currentMonth : undefined
  useEffect(() => {
    if (currentMonth === undefined) return
    const section = list.current?.querySelector(`[data-month="${currentMonth}"]`)
    if (section instanceof HTMLElement && list.current) {
      list.current.scrollTop = section.offsetTop - list.current.offsetTop
    }
  }, [currentMonth])

  const onDayClick = useCallback(
    (date: string) => {
      if (deadlinesByDate?.has(date)) setDialog({ kind: 'day', date })
      else if (date >= today) setDialog({ kind: 'add', date })
    },
    [deadlinesByDate, today],
  )

  if (state.status === 'LOADING')
    return <TopBar title="Calendrier" leading={<MainMenu current="calendar" />} />

  const editing =
    dialog?.kind === 'edit'
      ? [...state.deadlinesByDate.values()].flat().find((it) => it.deadline.id === dialog.id)
      : undefined
  return (
    <div className={styles.page}>
      <TopBar title="Calendrier" leading={<MainMenu current="calendar" />} />
      <div className={styles.calendar}>
        <div className={styles.weekDays} aria-hidden="true">
          {WEEK_DAYS.map((day, index) => (
            <span key={WEEK_DAY_NAMES[index]}>{day}</span>
          ))}
        </div>
        <div ref={list} className={styles.months}>
          {state.months.map((month) => (
            <CalendarMonth
              key={month}
              month={month}
              today={today}
              deadlinesByDate={state.deadlinesByDate}
              onDayClick={onDayClick}
            />
          ))}
        </div>
      </div>
      <Fab
        label="Nouvelle échéance"
        onClick={() => setDialog({ kind: 'add', date: addDays(today, DEFAULT_DAYS_AHEAD) })}
      />
      {dialog?.kind === 'day' && (
        <DayDeadlinesDialog
          date={dialog.date}
          today={today}
          deadlines={state.deadlinesByDate.get(dialog.date) ?? []}
          onAddDeadline={() => setDialog({ kind: 'add', date: dialog.date })}
          onEditDeadline={(details) => setDialog({ kind: 'edit', id: details.deadline.id })}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'add' && (
        <CalendarDeadlineDialog
          courses={state.courses}
          chaptersByCourse={state.chaptersByCourse}
          date={dialog.date}
          onConfirm={(courseId, form) => {
            setDialog(null)
            vm.addDeadline(courseId, form)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {editing && (
        <DeadlineDialog
          title="Modifier l’échéance"
          confirmLabel="Enregistrer"
          chapters={state.chaptersByCourse.get(editing.course.id) ?? []}
          initial={editing.deadline}
          onConfirm={(form) => {
            setDialog(null)
            vm.updateDeadline(editing.deadline.id, form)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
    </div>
  )
}
