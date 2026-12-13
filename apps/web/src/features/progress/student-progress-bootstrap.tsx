/**
 * Runs a silent one-time cloud progress sync on app startup when a student profile exists.
 */
import { useEffect } from 'react';
import { getStudentIdentity } from '../../data/api-client/student-identity-client';
import { syncStudentProgress } from '../../data/api-client/progress-sync-engine';

let started = false;

export function StudentProgressBootstrap() {
  useEffect(() => {
    if (started || !getStudentIdentity()) return;
    started = true;
    void syncStudentProgress().catch(() => {
      // Keep local progress intact when offline
    });
  }, []);

  return null;
}

export default StudentProgressBootstrap;
