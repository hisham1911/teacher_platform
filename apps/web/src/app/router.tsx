import { lazy, Suspense } from 'react';
import { createBrowserRouter, Outlet } from 'react-router';
import { RootLayout } from '../components/layout/root-layout';
import { RouteLoadingFallback } from './route-loading-fallback';
import { RequireAuth } from '../features/auth/require-auth';
import { RequirePlatformAdmin } from '../features/auth/require-platform-admin';
import { RequireTenant } from '../features/auth/require-tenant';

const HomePage = lazy(() => import('../routes/public/home-page'));
const TeachersPage = lazy(() => import('../routes/public/teachers-page'));
const StudentJoinPage = lazy(() => import('../routes/public/student-join-page'));
const PublicQuizPage = lazy(() => import('../routes/public/public-quiz-page'));
const PublicResultPage = lazy(() => import('../routes/public/public-result-page'));
const PublicCertificatePage = lazy(() => import('../routes/public/public-certificate-page'));
const PrivacyPage = lazy(() => import('../routes/public/privacy-page'));
const TermsPage = lazy(() => import('../routes/public/terms-page'));
const RouteErrorPage = lazy(() => import('../routes/public/route-error-page'));
const StudentPortalLoginPage = lazy(() => import('../routes/student/student-portal-login-page'));
const StudentHomePage = lazy(() => import('../routes/student/student-home-page'));

const LoginPage = lazy(() => import('../routes/auth/login-page'));
const SignupPage = lazy(() => import('../routes/auth/signup-page'));
const ForgotPasswordPage = lazy(() => import('../routes/auth/forgot-password-page'));
const ConfirmEmailPage = lazy(() => import('../routes/auth/confirm-email-page'));
const ResetPasswordPage = lazy(() => import('../routes/auth/reset-password-page'));

const OnboardingPage = lazy(() => import('../routes/onboarding/onboarding-page'));
const ChooseWorkspacePage = lazy(() => import('../routes/onboarding/choose-workspace-page'));

const DashboardPage = lazy(() => import('../routes/dashboard/dashboard-page'));
const SettingsPage = lazy(() => import('../routes/dashboard/settings-page'));
const ActivityNewPage = lazy(() => import('../routes/dashboard/activities/activity-new-page'));
const ActivityManagePage = lazy(() => import('../routes/dashboard/activities/activity-manage-page'));
const ActivityBuilderPage = lazy(() => import('../routes/dashboard/activities/activity-builder-page'));
const ActivityBulkQuestionsPage = lazy(() => import('../routes/dashboard/activities/activity-bulk-questions-page'));
const ActivityPreviewPage = lazy(() => import('../routes/dashboard/activities/activity-preview-page'));
const ActivityReadyPage = lazy(() => import('../routes/dashboard/activities/activity-ready-page'));
const StudentsPage = lazy(() => import('../routes/dashboard/students/students-page'));
const StudentNewPage = lazy(() => import('../routes/dashboard/students/student-new-page'));
const StudentDetailPage = lazy(() => import('../routes/dashboard/students/student-detail-page'));
const ClassesPage = lazy(() => import('../routes/dashboard/classes/classes-page'));
const ClassroomNewPage = lazy(() => import('../routes/dashboard/classes/classroom-new-page'));
const ClassroomDetailPage = lazy(() => import('../routes/dashboard/classes/classroom-detail-page'));
const AssignActivityPage = lazy(() => import('../routes/dashboard/assignments/assign-activity-page'));
const AssignmentDetailPage = lazy(() => import('../routes/dashboard/assignments/assignment-detail-page'));

const QuestionsPage = lazy(() => import('../routes/dashboard/questions/questions-page'));
const QuestionNewPage = lazy(() => import('../routes/dashboard/questions/question-new-page'));
const QuestionEditPage = lazy(() => import('../routes/dashboard/questions/question-edit-page'));
const QuestionPreviewPage = lazy(() => import('../routes/dashboard/questions/question-preview-page'));
const QuestionVersionsPage = lazy(() => import('../routes/dashboard/questions/question-versions-page'));

const QuizzesPage = lazy(() => import('../routes/dashboard/quizzes/quizzes-page'));
const QuizEditPage = lazy(() => import('../routes/dashboard/quizzes/quiz-edit-page'));
const QuizSessionsPage = lazy(() => import('../routes/dashboard/quizzes/quiz-sessions-page'));
const SurveyBuilderPage = lazy(() => import('../routes/dashboard/surveys/survey-builder-page'));
const SessionDetailPage = lazy(() => import('../routes/dashboard/sessions/session-detail-page'));
const LiveHostPage = lazy(() => import('../routes/dashboard/sessions/live-host-page'));
const SessionReportPage = lazy(() => import('../routes/dashboard/reports/session-report-page'));
const ReportsIndexPage = lazy(() => import('../routes/dashboard/reports/reports-index-page'));
const AttemptDetailPage = lazy(() => import('../routes/dashboard/reports/attempt-detail-page'));
const CertificatesPage = lazy(() => import('../routes/dashboard/certificates/certificates-page'));
const PlatformAdminPage = lazy(() => import('../routes/platform/platform-admin-page'));

const PlayPage = lazy(() => import('../routes/play/play-page'));

const PortalHomePage = lazy(() => import('../routes/portal/portal-home-page'));
const GrammarIndexPage = lazy(() => import('../routes/portal/grammar-index-page'));
const GrammarTopicPage = lazy(() => import('../routes/portal/grammar-topic-page'));
const ReadingIndexPage = lazy(() => import('../routes/portal/reading-index-page'));
const ReadingPassagePage = lazy(() => import('../routes/portal/reading-passage-page'));
const ListeningIndexPage = lazy(() => import('../routes/portal/listening-index-page'));
const ListeningActivityPage = lazy(() => import('../routes/portal/listening-activity-page'));
const SpeakingIndexPage = lazy(() => import('../routes/portal/speaking-index-page'));
const WritingIndexPage = lazy(() => import('../routes/portal/writing-index-page'));
const WritingActivityPage = lazy(() => import('../routes/portal/writing-activity-page'));
const CompetitionsIndexPage = lazy(() => import('../routes/portal/competitions-index-page'));
const PlacementTestPage = lazy(() => import('../routes/portal/placement-test-page'));
const SpeedChallengePage = lazy(() => import('../routes/portal/speed-challenge-page'));
const MillionChallengePage = lazy(() => import('../routes/portal/million-challenge-page'));
const GuestbookPage = lazy(() => import('../routes/portal/guestbook-page'));
const NationalJourneyPage = lazy(() => import('../routes/portal/national-journey-page'));
const StudentProfilePage = lazy(() => import('../routes/portal/student-profile-page'));
const TeacherAdminPage = lazy(() => import('../routes/portal/teacher-admin-page'));

export const router = createBrowserRouter([
  {
    errorElement: <RouteErrorPage />,
    element: (
      <RootLayout>
        <Suspense fallback={<RouteLoadingFallback />}>
          <Outlet />
        </Suspense>
      </RootLayout>
    ),
    children: [
      { path: '/', element: <PortalHomePage /> },
      { path: '/home', element: <HomePage /> },
      { path: '/portal', element: <PortalHomePage /> },
      { path: '/grammar', element: <GrammarIndexPage /> },
      { path: '/grammar/:topicSlug', element: <GrammarTopicPage /> },
      { path: '/reading', element: <ReadingIndexPage /> },
      { path: '/reading/:passageSlug', element: <ReadingPassagePage /> },
      { path: '/listening', element: <ListeningIndexPage /> },
      { path: '/listening/:activitySlug', element: <ListeningActivityPage /> },
      { path: '/writing', element: <WritingIndexPage /> },
      { path: '/writing/:promptSlug', element: <WritingActivityPage /> },
      { path: '/speaking', element: <SpeakingIndexPage /> },
      { path: '/competitions', element: <CompetitionsIndexPage /> },
      { path: '/competitions/million', element: <MillionChallengePage /> },
      { path: '/competitions/placement', element: <PlacementTestPage /> },
      { path: '/competitions/speed', element: <SpeedChallengePage /> },
      { path: '/challenge', element: <MillionChallengePage /> },
      { path: '/placement', element: <PlacementTestPage /> },
      { path: '/national-journey', element: <NationalJourneyPage /> },
      { path: '/profile', element: <StudentProfilePage /> },
      { path: '/guestbook', element: <GuestbookPage /> },
      { path: '/teacher-admin', element: <TeacherAdminPage /> },
      { path: '/teacher/dashboard', element: <TeacherAdminPage /> },
      { path: '/teachers', element: <TeachersPage /> },
      { path: '/join', element: <StudentJoinPage /> },
      { path: '/student', element: <StudentPortalLoginPage /> },
      { path: '/student/home', element: <StudentHomePage /> },
      { path: '/privacy', element: <PrivacyPage /> },
      { path: '/terms', element: <TermsPage /> },
      { path: '/auth/login', element: <LoginPage /> },
      { path: '/auth/signup', element: <SignupPage /> },
      { path: '/auth/forgot-password', element: <ForgotPasswordPage /> },
      { path: '/auth/confirm-email', element: <ConfirmEmailPage /> },
      { path: '/auth/reset-password', element: <ResetPasswordPage /> },
      {
        element: <RequireAuth />,
        children: [
          { path: '/onboarding', element: <OnboardingPage /> },
          { path: '/onboarding/choose', element: <ChooseWorkspacePage /> },
          {
            element: <RequireTenant />,
            children: [
              { path: '/dashboard', element: <DashboardPage /> },
              { path: '/dashboard/activities/new', element: <ActivityNewPage /> },
              { path: '/dashboard/activities/:quizId/manage', element: <ActivityManagePage /> },
              { path: '/dashboard/activities/:quizId/build', element: <ActivityBuilderPage /> },
              { path: '/dashboard/activities/:quizId/bulk', element: <ActivityBulkQuestionsPage /> },
              { path: '/dashboard/activities/:quizId/preview', element: <ActivityPreviewPage /> },
              { path: '/dashboard/activities/:quizId/ready', element: <ActivityReadyPage /> },
              { path: '/dashboard/activities/:quizId/assign', element: <AssignActivityPage /> },
              { path: '/dashboard/settings', element: <SettingsPage /> },
              { path: '/dashboard/students', element: <StudentsPage /> },
              { path: '/dashboard/students/new', element: <StudentNewPage /> },
              { path: '/dashboard/students/:studentId', element: <StudentDetailPage /> },
              { path: '/dashboard/classes', element: <ClassesPage /> },
              { path: '/dashboard/classes/new', element: <ClassroomNewPage /> },
              { path: '/dashboard/classes/:classroomId', element: <ClassroomDetailPage /> },
              { path: '/dashboard/assignments/:assignmentId', element: <AssignmentDetailPage /> },
              { path: '/dashboard/questions', element: <QuestionsPage /> },
              { path: '/dashboard/questions/bulk', element: <ActivityBulkQuestionsPage /> },
              { path: '/dashboard/questions/new', element: <QuestionNewPage /> },
              { path: '/dashboard/questions/:questionId/edit', element: <QuestionEditPage /> },
              { path: '/dashboard/questions/:questionId/preview', element: <QuestionPreviewPage /> },
              { path: '/dashboard/questions/:questionId/versions', element: <QuestionVersionsPage /> },
              { path: '/dashboard/quizzes', element: <QuizzesPage /> },
              { path: '/dashboard/quizzes/new', element: <ActivityNewPage /> },
              { path: '/dashboard/quizzes/:quizId/edit', element: <QuizEditPage /> },
              { path: '/dashboard/quizzes/:quizId/preview', element: <ActivityPreviewPage /> },
              { path: '/dashboard/quizzes/:quizId/publish', element: <ActivityManagePage /> },
              { path: '/dashboard/quizzes/:quizId/sessions', element: <QuizSessionsPage /> },
              { path: '/dashboard/quizzes/:quizId/survey', element: <SurveyBuilderPage /> },
              { path: '/dashboard/sessions/:sessionId', element: <SessionDetailPage /> },
              { path: '/dashboard/sessions/:sessionId/live', element: <LiveHostPage /> },
              { path: '/dashboard/reports', element: <ReportsIndexPage /> },
              { path: '/dashboard/reports/:sessionId', element: <SessionReportPage /> },
              { path: '/dashboard/attempts/:attemptId', element: <AttemptDetailPage /> },
              { path: '/dashboard/certificates', element: <CertificatesPage /> },
            ],
          },
          {
            element: <RequirePlatformAdmin />,
            children: [{ path: '/platform', element: <PlatformAdminPage /> }],
          },
        ],
      },
      { path: '/play/:joinCode', element: <PlayPage /> },
      { path: '/q/:publicCode', element: <PublicQuizPage /> },
      { path: '/result/:publicToken', element: <PublicResultPage /> },
      { path: '/certificate/:publicToken', element: <PublicCertificatePage /> },
    ],
  },
]);
