import { useVisibilityActions } from '../../../library/presentation/viewmodels/useVisibilityActions'
import { useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router'
import { toHexColor } from '../../../../core/utils/color'
import {
  courseDeadlinesPath,
  coursesPath,
  exercisePath,
  flashcardTrainingPath,
  Routes,
  type ExerciseState,
} from '../../../../navigation/routes'
import { ActionsMenu } from '../../../../shared/components/ActionsMenu'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { FloatingFab } from '../../../../shared/components/FloatingFab'
import { IconButton } from '../../../../shared/components/IconButton'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import type { ChapterSortOrder } from '../../../course/domain/entities/Course'
import { TeachersDialog } from '../../../course/presentation/components/TeachersDialog'
import { ExerciseDialog } from '../../../learning/presentation/components/ExerciseDialog'
import { TermExportDialog } from '../../../transfer/presentation/components/TermExportDialog'
import { DeadlineBanner } from '../../../deadline/presentation/components/DeadlineBanner'
import { chapterTitle } from '../../domain/usecases/ChapterOrder'
import { AssignTeachersDialog } from '../components/AssignTeachersDialog'
import { ChapterCard } from '../components/ChapterCard'
import { NewChapterDialog } from '../components/NewChapterDialog'
import { ReorderChapters } from '../components/ReorderChapters'
import { TitleDialog } from '../components/TitleDialog'
import { TeacherAccordion } from '../components/TeacherAccordion'
import {
  useChapterListViewModel,
  type ChapterListItem,
} from '../viewmodels/useChapterListViewModel'
import styles from './ChapterListScreen.module.css'

const SORT_LABELS: Record<ChapterSortOrder, string> = {
  CREATION: 'Ordre de création',
  ALPHABETICAL: 'Ordre alphabétique',
  NUMBER: 'Numéro de chapitre',
}

type OpenDialog =
  | { readonly kind: 'create' }
  | { readonly kind: 'rename'; readonly chapterId: string }
  | { readonly kind: 'assign'; readonly chapterId: string }
  | { readonly kind: 'delete'; readonly chapterId: string }
  | { readonly kind: 'courseTeachers' }
  | { readonly kind: 'exercise' }
  | { readonly kind: 'export' }

// A course and its chapters, like ChapterListScreen.kt. Opening a chapter
// comes with the definitions.
export function ChapterListScreen() {
  const user = useCurrentUser()
  const visibility = useVisibilityActions(user.id)
  const { courseId = '' } = useParams()
  const vm = useChapterListViewModel(user.id, courseId)
  const { state } = vm
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const [deadlineIndex, setDeadlineIndex] = useState(0)
  const location = useLocation()
  const navigate = useNavigate()

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND') return <Navigate to={Routes.home} replace />

  const { course } = state
  const backTo = coursesPath({ yearId: course.yearId, period: course.period })
  const shownDeadline = state.deadlines[Math.min(deadlineIndex, state.deadlines.length - 1)]
  const toRevise = new Set(shownDeadline?.chapterIds ?? [])
  const dialogItem =
    dialog && 'chapterId' in dialog
      ? state.chapters.find((item) => item.chapter.id === dialog.chapterId)
      : undefined
  const sortOptions = (Object.keys(SORT_LABELS) as ChapterSortOrder[]).filter(
    (order) => order !== 'NUMBER' || course.numberedChapters,
  )

  const renderCard = (item: ChapterListItem) => (
    <ChapterCard
      key={item.chapter.id}
      chapter={item.chapter}
      number={item.number}
      progress={item.progress}
      stats={item.stats}
      teacherNames={item.teacherNames}
      highlighted={toRevise.has(item.chapter.id)}
      onRename={() => setDialog({ kind: 'rename', chapterId: item.chapter.id })}
      onTeachers={() => setDialog({ kind: 'assign', chapterId: item.chapter.id })}
      onToggleVisibility={() => visibility.setChapter(item.chapter.id, !item.chapter.isPublic)}
      onDelete={() => setDialog({ kind: 'delete', chapterId: item.chapter.id })}
    />
  )

  return (
    <>
      <TopBar
        title={course.name}
        backTo={backTo}
        accentColor={toHexColor(course.color)}
        actions={
          state.reorder === null && (
            <>
              <ActionsMenu
                icon="sort"
                label="Trier les chapitres"
                actions={sortOptions.map((order) => ({
                  label: SORT_LABELS[order],
                  selected: order === course.chapterSortOrder,
                  onSelect: () => vm.setSortOrder(order),
                }))}
              />
              <IconButton
                icon="upload"
                label="Exporter le cours"
                onClick={() => setDialog({ kind: 'export' })}
              />
              <IconButton
                icon="event"
                label="Échéances"
                onClick={() => void navigate(courseDeadlinesPath(course.id))}
              />
              <IconButton
                icon="teachers"
                label="Profs du cours"
                onClick={() => setDialog({ kind: 'courseTeachers' })}
              />
            </>
          )
        }
      />
      <main className={styles.content}>
        {state.reorder !== null ? (
          <ReorderChapters
            chapters={state.reorder}
            onMove={vm.moveChapter}
            onConfirm={vm.confirmReorder}
            onCancel={vm.cancelReorder}
          />
        ) : (
          <>
            {state.deadlines.length > 0 && (
              <DeadlineBanner
                deadlines={state.deadlines}
                index={Math.min(deadlineIndex, state.deadlines.length - 1)}
                onIndexChange={setDeadlineIndex}
                today={vm.today}
                to={courseDeadlinesPath(course.id)}
              />
            )}
            {course.teachers.length > 0 && (
              <button
                type="button"
                className={styles.teachers}
                onClick={() => setDialog({ kind: 'courseTeachers' })}
              >
                Profs : {course.teachers.map((it) => it.name).join(', ')}
              </button>
            )}
            {state.chapters.length === 0 && (
              <p className={styles.empty}>Aucun chapitre dans ce cours.</p>
            )}
            {state.groups === null
              ? state.chapters.map(renderCard)
              : state.groups.map((group) => (
                  <TeacherAccordion
                    key={group.teacherId}
                    name={group.name}
                    count={group.items.length}
                    open={!state.foldedGroups.has(group.teacherId)}
                    onToggle={() => vm.toggleGroup(group.teacherId)}
                  >
                    {group.items.map(renderCard)}
                  </TeacherAccordion>
                ))}
          </>
        )}
      </main>
      {state.reorder === null && (
        <>
          {(state.definitions.length > 0 || state.flashcards.length > 0) && (
            <FloatingFab
              id="exercise"
              label="Exercice"
              icon="puzzle"
              variant="secondary"
              onClick={() => setDialog({ kind: 'exercise' })}
            />
          )}
          <FloatingFab
            id="add"
            label="Nouveau chapitre"
            onClick={() => setDialog({ kind: 'create' })}
          />
        </>
      )}

      {dialog?.kind === 'create' && (
        <NewChapterDialog
          teachers={course.teachers}
          onConfirm={(title, teacherIds) => {
            setDialog(null)
            void vm.addChapter(title, teacherIds)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'rename' && dialogItem && (
        <TitleDialog
          title="Renommer le chapitre"
          label="Titre du chapitre"
          confirmLabel="Renommer"
          initial={dialogItem.chapter.title}
          onConfirm={(title) => {
            setDialog(null)
            void vm.renameChapter(dialogItem.chapter.id, title)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'assign' && dialogItem && (
        <AssignTeachersDialog
          chapterTitle={dialogItem.chapter.title}
          teachers={course.teachers}
          selectedIds={dialogItem.chapter.teacherIds}
          onConfirm={(ids) => {
            setDialog(null)
            void vm.setChapterTeachers(dialogItem.chapter.id, ids)
          }}
          onManage={() => setDialog({ kind: 'courseTeachers' })}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'courseTeachers' && (
        <TeachersDialog
          teachers={course.teachers}
          onAdd={(name) => void vm.addTeacher(name)}
          onRename={(id, name) => void vm.renameTeacher(id, name)}
          onRemove={(id) => void vm.removeTeacher(id)}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'exercise' && (
        <ExerciseDialog
          definitions={state.definitions}
          flashcards={state.flashcards}
          chapters={state.chapters.map((item) => ({
            id: item.chapter.id,
            title: chapterTitle(item.chapter, item.number),
          }))}
          onStart={(ids) => {
            const exerciseState: ExerciseState = { from: location.pathname }
            void navigate(exercisePath(ids), { state: exerciseState })
          }}
          onStartFlashcards={(ids) => {
            const exerciseState: ExerciseState = { from: location.pathname }
            void navigate(flashcardTrainingPath(ids), { state: exerciseState })
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'export' && (
        <TermExportDialog
          target={{ kind: 'course', courseId: course.id }}
          initialKind="DEFINITIONS"
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && dialogItem && (
        <ConfirmDialog
          title="Supprimer ce chapitre ?"
          message={`Le chapitre « ${chapterTitle(dialogItem.chapter, dialogItem.number)} », ses définitions et ses flashcards seront supprimés.`}
          onConfirm={() => {
            setDialog(null)
            void vm.deleteChapter(dialogItem.chapter.id)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
    </>
  )
}
