import { lazy, Suspense } from 'react';
import { createBrowserRouter, Outlet } from 'react-router';
import { RootLayout } from '../components/layout/root-layout';
import { RouteLoadingFallback } from './route-loading-fallback';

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
const PrivacyPage = lazy(() => import('../routes/public/privacy-page'));
const TermsPage = lazy(() => import('../routes/public/terms-page'));
const RouteErrorPage = lazy(() => import('../routes/public/route-error-page'));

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
      { path: '/privacy', element: <PrivacyPage /> },
      { path: '/terms', element: <TermsPage /> },
    ],
  },
]);
