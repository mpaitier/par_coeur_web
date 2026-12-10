import { Navigate, type RouteObject } from 'react-router'
import { ProfileSetupScreen } from '../features/account/presentation/screens/ProfileSetupScreen'
import { SignInScreen } from '../features/auth/presentation/screens/SignInScreen'
import { SignUpScreen } from '../features/auth/presentation/screens/SignUpScreen'
import { CalendarScreen } from '../features/calendar/presentation/screens/CalendarScreen'
import { ChapterListScreen } from '../features/chapter/presentation/screens/ChapterListScreen'
import { CourseListScreen } from '../features/course/presentation/screens/CourseListScreen'
import { CourseThemed } from '../features/course/presentation/theme/CourseThemed'
import { DeadlineListScreen } from '../features/deadline/presentation/screens/DeadlineListScreen'
import { DefinitionDetailScreen } from '../features/definition/presentation/screens/DefinitionDetailScreen'
import { DefinitionListScreen } from '../features/definition/presentation/screens/DefinitionListScreen'
import { FlashcardDetailScreen } from '../features/flashcard/presentation/screens/FlashcardDetailScreen'
import { FlashcardTrainingScreen } from '../features/flashcard/presentation/screens/FlashcardTrainingScreen'
import { ExerciseScreen } from '../features/learning/presentation/screens/ExerciseScreen'
import { LibraryScreen } from '../features/library/presentation/screens/LibraryScreen'
import { SettingsScreen } from '../features/settings/presentation/screens/SettingsScreen'
import { YearListScreen } from '../features/year/presentation/screens/YearListScreen'
import { ProfileSetupOnly, RedirectIfSignedIn, RequireAuth, RequireProfile } from './guards'
import { Routes } from './routes'

export const appRoutes: RouteObject[] = [
  {
    element: <RedirectIfSignedIn />,
    children: [
      { path: Routes.signIn, element: <SignInScreen /> },
      { path: Routes.signUp, element: <SignUpScreen /> },
    ],
  },
  {
    element: <RequireAuth />,
    children: [
      {
        element: <ProfileSetupOnly />,
        children: [{ path: Routes.profileSetup, element: <ProfileSetupScreen /> }],
      },
      {
        element: <RequireProfile />,
        children: [
          { path: Routes.home, element: <YearListScreen /> },
          { path: Routes.calendar, element: <CalendarScreen /> },
          { path: Routes.settings, element: <SettingsScreen /> },
          { path: Routes.library, element: <LibraryScreen /> },
          { path: Routes.coursesOfPeriod, element: <CourseListScreen /> },
          { path: Routes.unplacedCourses, element: <CourseListScreen /> },
          {
            path: Routes.course,
            element: (
              <CourseThemed target="course">
                <ChapterListScreen />
              </CourseThemed>
            ),
          },
          {
            path: Routes.courseDeadlines,
            element: (
              <CourseThemed target="course">
                <DeadlineListScreen />
              </CourseThemed>
            ),
          },
          {
            path: Routes.chapter,
            element: (
              <CourseThemed target="chapter">
                <DefinitionListScreen />
              </CourseThemed>
            ),
          },
          {
            path: Routes.definition,
            element: (
              <CourseThemed target="definition">
                <DefinitionDetailScreen />
              </CourseThemed>
            ),
          },
          {
            path: Routes.exercise,
            element: (
              <CourseThemed target="exercise">
                <ExerciseScreen />
              </CourseThemed>
            ),
          },
          {
            path: Routes.flashcard,
            element: (
              <CourseThemed target="flashcard">
                <FlashcardDetailScreen />
              </CourseThemed>
            ),
          },
          {
            path: Routes.flashcardTraining,
            element: (
              <CourseThemed target="flashcardTraining">
                <FlashcardTrainingScreen />
              </CourseThemed>
            ),
          },
        ],
      },
    ],
  },
  // Unknown address: back to the home, or to the sign in through RequireAuth
  { path: '*', element: <Navigate to={Routes.home} replace /> },
]
