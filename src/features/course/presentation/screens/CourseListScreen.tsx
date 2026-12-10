import { useVisibilityActions } from '../../../library/presentation/viewmodels/useVisibilityActions'
import { useEffect, useMemo, useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { Routes } from '../../../../navigation/routes'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { Fab } from '../../../../shared/components/Fab'
import { FabStack } from '../../../../shared/components/FabStack'
import { PRESET_COLORS } from '../../../../shared/components/presetColors'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { isPeriodOf } from '../../../year/domain/entities/PeriodType'
import { UNPLACED, type YearPlace } from '../../../year/domain/entities/StudyYear'
import { LastPlaceUseCases } from '../../../year/domain/usecases/LastPlaceUseCases'
import { YearPlaceDialog } from '../../../year/presentation/components/YearPlaceDialog'
import { yearPlaceLabel } from '../../../year/presentation/components/yearLabels'
import { CourseCard } from '../components/CourseCard'
import { CourseDialog } from '../components/CourseDialog'
import { TeachersDialog } from '../components/TeachersDialog'
import { useCourseListViewModel } from '../viewmodels/useCourseListViewModel'
import styles from './CourseListScreen.module.css'

// Which dialog is open; only ids are kept, the course itself comes from the state
type OpenDialog =
  | { readonly kind: 'create' }
  | { readonly kind: 'edit'; readonly courseId: string }
  | { readonly kind: 'teachers'; readonly courseId: string; readonly justCreated: boolean }
  | { readonly kind: 'move'; readonly courseId: string }
  | { readonly kind: 'delete'; readonly courseId: string }
  | { readonly kind: 'publish'; readonly courseId: string }

// Courses of a period (or of no year), like CourseListScreen.kt. The courses
// of no year are only moved away: no creation there.
export function CourseListScreen() {
  const user = useCurrentUser()
  const visibility = useVisibilityActions(user.id)
  const { lastPlaceRepository } = useAppContainer()
  const { yearId, period } = useParams()
  const place = useMemo<YearPlace>(
    () => (yearId === undefined ? UNPLACED : { yearId, period: Number(period) }),
    [yearId, period],
  )
  const vm = useCourseListViewModel(user.id, place)
  const { state } = vm
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const validPlace =
    state.status === 'READY' &&
    (state.year === null || isPeriodOf(state.year.periodType, place.period))

  // The site reopens here next time
  useEffect(() => {
    if (validPlace) new LastPlaceUseCases(lastPlaceRepository).save(place)
  }, [validPlace, lastPlaceRepository, place])

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND' || !validPlace) return <Navigate to={Routes.home} replace />

  const unplaced = state.year === null
  const title = state.year ? yearPlaceLabel(state.year, place.period) : 'Sans année'
  const dialogCourse =
    dialog && dialog.kind !== 'create'
      ? state.courses.find((item) => item.course.id === dialog.courseId)?.course
      : undefined

  return (
    <>
      <TopBar title={title} backTo={Routes.home} />
      <main className={styles.content}>
        {unplaced && (
          <p className={styles.info}>
            Cours créés avant les années. Déplace-les dans une année avec le menu de chaque cours.
          </p>
        )}
        {state.courses.length === 0 && <p className={styles.empty}>Aucun cours pour l’instant.</p>}
        {state.courses.map((item) => (
          <CourseCard
            key={item.course.id}
            course={item.course}
            progress={item.progress}
            stats={item.stats}
            nextDeadline={item.nextDeadline}
            today={vm.today}
            onEdit={() => setDialog({ kind: 'edit', courseId: item.course.id })}
            onTeachers={() =>
              setDialog({ kind: 'teachers', courseId: item.course.id, justCreated: false })
            }
            onMove={() => setDialog({ kind: 'move', courseId: item.course.id })}
            // Sharing asks first; taking out of the library does not
            onToggleVisibility={() =>
              item.course.isPublic
                ? visibility.setCourse(item.course.id, false)
                : setDialog({ kind: 'publish', courseId: item.course.id })
            }
            onDelete={() => setDialog({ kind: 'delete', courseId: item.course.id })}
          />
        ))}
      </main>
      {!unplaced && (
        <FabStack>
          <Fab label="Nouveau cours" onClick={() => setDialog({ kind: 'create' })} />
        </FabStack>
      )}

      {dialog?.kind === 'create' && (
        <CourseDialog
          // Each new course starts with a different preset color
          initial={{
            name: '',
            color: PRESET_COLORS[state.courses.length % PRESET_COLORS.length] ?? 0,
            numberedChapters: false,
          }}
          recentColors={vm.recentColors}
          editing={false}
          onConfirm={(draft) => {
            setDialog(null)
            // Then offers to add its teachers, like the app
            void vm.addCourse(draft).then((course) => {
              if (course) setDialog({ kind: 'teachers', courseId: course.id, justCreated: true })
            })
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'edit' && dialogCourse && (
        <CourseDialog
          initial={dialogCourse}
          recentColors={vm.recentColors}
          editing
          onConfirm={(draft) => {
            setDialog(null)
            void vm.updateCourse(dialogCourse.id, draft)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'teachers' && dialogCourse && (
        <TeachersDialog
          teachers={dialogCourse.teachers}
          onAdd={(name) => void vm.addTeacher(dialogCourse.id, name)}
          onRename={(id, name) => void vm.renameTeacher(dialogCourse.id, id, name)}
          onRemove={(id) => void vm.removeTeacher(dialogCourse.id, id)}
          onDismiss={() => setDialog(null)}
          {...(dialog.justCreated
            ? {
                info: `Facultatif : ajoute les profs de « ${dialogCourse.name} ». Tu pourras aussi le faire plus tard depuis le cours.`,
              }
            : {})}
        />
      )}
      {dialog?.kind === 'move' && dialogCourse && (
        <YearPlaceDialog
          title="Déplacer le cours"
          confirmLabel="Déplacer"
          message={dialogCourse.name}
          years={state.years}
          initialPlace={{ yearId: dialogCourse.yearId, period: dialogCourse.period }}
          recentColors={vm.recentColors}
          onCreateYear={vm.addYear}
          onConfirm={(target) => {
            setDialog(null)
            void vm.moveCourse(dialogCourse.id, target)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'publish' && dialogCourse && (
        <ConfirmDialog
          title="Partager ce cours ?"
          message={`« ${dialogCourse.name} » sera visible dans la librairie par les autres utilisateurs, avec ses chapitres, définitions et flashcards sauf ceux rendus privés. La progression et les échéances restent privées.`}
          confirmLabel="Rendre public"
          onConfirm={() => {
            setDialog(null)
            visibility.setCourse(dialogCourse.id, true)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && dialogCourse && (
        <ConfirmDialog
          title="Supprimer ce cours ?"
          message={`« ${dialogCourse.name} » sera supprimé, avec ses chapitres, leurs définitions et flashcards, et ses échéances.`}
          onConfirm={() => {
            setDialog(null)
            void vm.deleteCourse(dialogCourse.id)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
    </>
  )
}
