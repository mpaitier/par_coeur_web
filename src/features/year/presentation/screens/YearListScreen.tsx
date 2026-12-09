import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { coursesPath, Routes } from '../../../../navigation/routes'
import { Button } from '../../../../shared/components/Button'
import { ConfirmDialog } from '../../../../shared/components/ConfirmDialog'
import { Fab } from '../../../../shared/components/Fab'
import { TopBar } from '../../../../shared/components/TopBar'
import { SignOutUseCase } from '../../../auth/domain/usecases/SignOutUseCase'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { UNPLACED } from '../../domain/entities/StudyYear'
import { LastPlaceUseCases } from '../../domain/usecases/LastPlaceUseCases'
import { YearCard, UnplacedCard } from '../components/YearCard'
import { YearDialog } from '../components/YearDialog'
import { yearLabel } from '../components/yearLabels'
import { useYearListViewModel } from '../viewmodels/useYearListViewModel'
import styles from './YearListScreen.module.css'

// Which dialog is open; only ids are kept, the year itself comes from the state
type OpenDialog =
  | { readonly kind: 'create' }
  | { readonly kind: 'edit'; readonly yearId: string }
  | { readonly kind: 'delete'; readonly yearId: string }
  | { readonly kind: 'cannotDelete'; readonly yearId: string }

// Home screen: the years of study. Each year shows its periods: a click on
// one opens its courses.
export function YearListScreen() {
  const user = useCurrentUser()
  const { authRepository, lastPlaceRepository } = useAppContainer()
  const { state, recentColors, nextColor, addYear, updateYear, deleteYear } = useYearListViewModel(
    user.id,
  )
  const [dialog, setDialog] = useState<OpenDialog | null>(null)
  const location = useLocation()
  const navigate = useNavigate()

  // At launch (first page of the tab), the period left open last time is
  // reopened above the years. Coming back to the years forgets it.
  useEffect(() => {
    const lastPlace = new LastPlaceUseCases(lastPlaceRepository)
    const place = location.key === 'default' ? lastPlace.get() : null
    if (place) {
      // New entry key: going back to the years does not reopen the period
      void navigate(Routes.home, { replace: true })
      void navigate(coursesPath(place))
    } else {
      lastPlace.clear()
    }
  }, [lastPlaceRepository, location.key, navigate])

  const dialogYear =
    dialog && dialog.kind !== 'create'
      ? state.years.find((item) => item.year.id === dialog.yearId)
      : undefined

  return (
    <>
      <TopBar
        title={<span className={styles.logo}>Par cœur</span>}
        actions={
          <Button variant="text" onClick={() => void new SignOutUseCase(authRepository).execute()}>
            Se déconnecter
          </Button>
        }
      />
      <main className={styles.content}>
        {!state.isLoading && state.years.length === 0 && state.unplacedCourseCount === 0 && (
          <p className={styles.empty}>
            Aucune année pour l’instant. Commence par créer ton année d’étude.
          </p>
        )}
        {state.years.map((item) => (
          <YearCard
            key={item.year.id}
            year={item.year}
            courseCounts={item.courseCounts}
            periodPath={(period) => coursesPath({ yearId: item.year.id, period })}
            onEdit={() => setDialog({ kind: 'edit', yearId: item.year.id })}
            onDelete={() =>
              setDialog({
                kind: item.courseCount > 0 ? 'cannotDelete' : 'delete',
                yearId: item.year.id,
              })
            }
          />
        ))}
        {state.unplacedCourseCount > 0 && (
          <UnplacedCard courseCount={state.unplacedCourseCount} to={coursesPath(UNPLACED)} />
        )}
      </main>
      <Fab label="Nouvelle année" onClick={() => setDialog({ kind: 'create' })} />

      {dialog?.kind === 'create' && (
        <YearDialog
          initial={{ level: 'FIRST', naming: 'DEGREE', color: nextColor, periodType: 'SEMESTER' }}
          recentColors={recentColors}
          editing={false}
          onConfirm={(draft) => {
            setDialog(null)
            void addYear(draft)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'edit' && dialogYear && (
        <YearDialog
          initial={dialogYear.year}
          recentColors={recentColors}
          editing
          onConfirm={(draft) => {
            setDialog(null)
            void updateYear(dialogYear.year.id, draft)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'delete' && dialogYear && (
        <ConfirmDialog
          title="Supprimer cette année ?"
          message={`« ${yearLabel(dialogYear.year)} » sera supprimée.`}
          onConfirm={() => {
            setDialog(null)
            void deleteYear(dialogYear.year.id)
          }}
          onDismiss={() => setDialog(null)}
        />
      )}
      {dialog?.kind === 'cannotDelete' && dialogYear && (
        <ConfirmDialog
          title="Année pas encore supprimable"
          message={`« ${yearLabel(dialogYear.year)} » contient ${dialogYear.courseCount} cours. Le site ne sait pas encore supprimer les cours : supprime l’année depuis l’app, ou attends la prochaine version du site.`}
          confirmLabel="OK"
          showCancel={false}
          onConfirm={() => setDialog(null)}
          onDismiss={() => setDialog(null)}
        />
      )}
    </>
  )
}
