import { RouterProvider } from 'react-router';
import { StudentProgressBootstrap } from '../features/progress/student-progress-bootstrap';
import { router } from './router';

export function App() {
  return (
    <>
      <StudentProgressBootstrap />
      <RouterProvider router={router} />
    </>
  );
}
