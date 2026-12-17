import { Navigate, type RouteObject } from 'react-router'
import { AccountDeletionScreen } from '../features/account/presentation/screens/AccountDeletionScreen'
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
import { TermImportScreen } from '../features/transfer/presentation/screens/TermImportScreen'
import { FlashcardDetailScreen } from '../features/flashcard/presentation/screens/FlashcardDetailScreen'
import { FlashcardTrainingScreen } from '../features/flashcard/presentation/screens/FlashcardTrainingScreen'
import { ExerciseScreen } from '../features/learning/presentation/screens/ExerciseScreen'
import { AuthorScreen } from '../features/library/presentation/screens/AuthorScreen'
import { LibraryScreen } from '../features/library/presentation/screens/LibraryScreen'
import { TermsAcceptanceScreen } from '../features/moderation/presentation/screens/TermsAcceptanceScreen'
import { PrivacyPolicyScreen } from '../features/moderation/presentation/screens/PrivacyPolicyScreen'
import { TermsScreen } from '../features/moderation/presentation/screens/TermsScreen'
import { SettingsScreen } from '../features/settings/presentation/screens/SettingsScreen'
import { YearListScreen } from '../features/year/presentation/screens/YearListScreen'
import {
  ProfileSetupOnly,
  RedirectIfSignedIn,
  RequireAuth,
  RequireProfile,
  RequireTerms,
  TermsAcceptanceOnly,
} from './guards'
import { Routes } from './routes'

export const appRoutes: RouteObject[] = [
  // Public: signed in or not, terms accepted or not
  { path: Routes.accountDeletion, element: <AccountDeletionScreen /> },
  { path: Routes.privacyPolicy, element: <PrivacyPolicyScreen /> },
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
        element: <TermsAcceptanceOnly />,
        children: [{ path: Routes.termsAcceptance, element: <TermsAcceptanceScreen /> }],
      },
      {
        element: <RequireTerms />,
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
              { path: Routes.terms, element: <TermsScreen /> },
              { path: Routes.library, element: <LibraryScreen /> },
              { path: Routes.author, element: <AuthorScreen /> },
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
                path: Routes.chapterImport,
                element: (
                  <CourseThemed target="chapter">
                    <TermImportScreen />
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
    ],
  },
  // Unknown address: back to the home, or to the sign in through RequireAuth
  { path: '*', element: <Navigate to={Routes.home} replace /> },
]
