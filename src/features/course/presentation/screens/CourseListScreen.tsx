import { useEffect, useMemo } from 'react'
import { Navigate, useParams } from 'react-router'
import { useAppContainer } from '../../../../core/di/AppContainer'
import { toHexColor } from '../../../../core/utils/color'
import { Routes } from '../../../../navigation/routes'
import { TopBar } from '../../../../shared/components/TopBar'
import { useCurrentUser } from '../../../auth/presentation/viewmodels/session'
import { isPeriodOf } from '../../../year/domain/entities/PeriodType'
import { UNPLACED, type YearPlace } from '../../../year/domain/entities/StudyYear'
import { LastPlaceUseCases } from '../../../year/domain/usecases/LastPlaceUseCases'
import { yearPlaceLabel } from '../../../year/presentation/components/yearLabels'
import { useCoursesOfPlace } from '../viewmodels/useCoursesOfPlace'
import styles from './CourseListScreen.module.css'

// Courses of a period (or of no year). Read only for now: creating, opening
// and editing courses come with the course feature.
export function CourseListScreen() {
  const user = useCurrentUser()
  const { lastPlaceRepository } = useAppContainer()
  const { yearId, period } = useParams()
  const place = useMemo<YearPlace>(
    () => (yearId === undefined ? UNPLACED : { yearId, period: Number(period) }),
    [yearId, period],
  )
  const state = useCoursesOfPlace(user.id, place)
  const validPlace =
    state.status === 'READY' &&
    (state.year === null || isPeriodOf(state.year.periodType, place.period))

  // The site reopens here next time
  useEffect(() => {
    if (validPlace) new LastPlaceUseCases(lastPlaceRepository).save(place)
  }, [validPlace, lastPlaceRepository, place])

  if (state.status === 'LOADING') return <TopBar title="" backTo={Routes.home} />
  if (state.status === 'NOT_FOUND' || !validPlace) return <Navigate to={Routes.home} replace />

  const title = state.year ? yearPlaceLabel(state.year, place.period) : 'Sans année'
  return (
    <>
      <TopBar title={title} backTo={Routes.home} />
      <main className={styles.content}>
        {state.year === null && (
          <p className={styles.info}>
            Cours créés avant les années. Déplace-les dans une année avec le menu de chaque cours.
          </p>
        )}
        {state.courses.length === 0 ? (
          <p className={styles.empty}>Aucun cours dans cette période.</p>
        ) : (
          <ul className={styles.list}>
            {state.courses.map((course) => (
              <li key={course.id} className={styles.course}>
                <span className={styles.stripe} style={{ background: toHexColor(course.color) }} />
                <span className={styles.name}>{course.name}</span>
              </li>
            ))}
          </ul>
        )}
        <p className={styles.info}>
          La création et l’ouverture des cours arrivent dans la prochaine version du site.
        </p>
      </main>
    </>
  )
}
