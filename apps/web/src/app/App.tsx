import { RouterProvider } from 'react-router';
import { AuthBootstrapGate } from '../features/auth/auth-bootstrap';
import { StudentProgressBootstrap } from '../features/progress/student-progress-bootstrap';
import { AppProviders } from './providers';
import { router } from './router';

export function App() {
  return (
    <AppProviders>
      <StudentProgressBootstrap />
      <AuthBootstrapGate>
        <RouterProvider router={router} />
      </AuthBootstrapGate>
    </AppProviders>
  );
}
