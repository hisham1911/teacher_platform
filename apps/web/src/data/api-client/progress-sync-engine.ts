/**
 * Serialized bidirectional sync engine between local student progress and Supabase REST.
 */
import { getStudentIdentity } from './student-identity-client';
import {
  getLocalProgressSnapshot,
  hydrateLocalProgressFromCloud,
  upsertCloudProgress,
  type ProgressSnapshot,
} from './student-progress-client';

let hydrationInProgress = false;
let pushQueue: Promise<unknown> = Promise.resolve();

export function isProgressHydrating(): boolean {
  return hydrationInProgress;
}

async function pushLatestSnapshot(): Promise<ProgressSnapshot | null> {
  if (hydrationInProgress) return null;
  const identity = getStudentIdentity();
  if (!identity) return null;
  const snapshot = getLocalProgressSnapshot(identity);
  if (!snapshot) return null;
  await upsertCloudProgress(snapshot);
  return snapshot;
}

export function pushProgressToCloud(): Promise<ProgressSnapshot | null> {
  const task = pushQueue.then(pushLatestSnapshot, pushLatestSnapshot);
  pushQueue = task.then(
    () => undefined,
    () => undefined,
  );
  return task;
}

export async function hydrateStudentProgress(): Promise<ProgressSnapshot | null> {
  if (hydrationInProgress) return getLocalProgressSnapshot();
  hydrationInProgress = true;
  try {
    return await hydrateLocalProgressFromCloud(getStudentIdentity());
  } finally {
    hydrationInProgress = false;
  }
}

export async function syncStudentProgress(): Promise<ProgressSnapshot | null> {
  const identity = getStudentIdentity();
  if (!identity) return null;

  const merged = await hydrateStudentProgress();
  const snapshot = merged ?? getLocalProgressSnapshot(identity);
  if (!snapshot) return null;
  return pushProgressToCloud();
}
