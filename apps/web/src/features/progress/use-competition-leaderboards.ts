/**
 * Reactive hook for loading all per-challenge competition leaderboards for English Spark.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  loadAllCompetitionLeaderboards,
  type CompetitionCategory,
  type CompetitionLeaderboardData,
} from '../../data/api-client/competition-stats-client';
import {
  STUDENT_RESULTS_SYNCED_EVENT,
  STUDENT_RESULTS_UPDATED_EVENT,
} from '../../data/api-client/guestbook-client';
import {
  REWARDS_UPDATED_EVENT,
  STUDENT_IDENTITY_UPDATED_EVENT,
} from '../../data/api-client/student-identity-client';
import { PROGRESS_SYNC_EVENT } from '../../data/api-client/student-progress-client';
import { useStudentProgressSummary } from './use-student-progress';

export function useAllCompetitionLeaderboards(enabled = true): {
  leaderboards: Record<CompetitionCategory, CompetitionLeaderboardData> | null;
  loading: boolean;
} {
  const { identity } = useStudentProgressSummary();
  const [leaderboards, setLeaderboards] = useState<Record<
    CompetitionCategory,
    CompetitionLeaderboardData
  > | null>(null);
  const [loading, setLoading] = useState<boolean>(enabled);
  const loadSeqRef = useRef(0);

  const refresh = useCallback(async () => {
    if (!enabled) {
      setLeaderboards(null);
      setLoading(false);
      return;
    }
    const seq = loadSeqRef.current + 1;
    loadSeqRef.current = seq;
    setLoading(true);
    try {
      const data = await loadAllCompetitionLeaderboards(identity);
      if (loadSeqRef.current === seq) {
        setLeaderboards(data);
      }
    } catch {
      if (loadSeqRef.current === seq) {
        setLeaderboards(null);
      }
    } finally {
      if (loadSeqRef.current === seq) {
        setLoading(false);
      }
    }
  }, [enabled, identity]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;
    const handleUpdate = () => void refresh();
    window.addEventListener(STUDENT_RESULTS_UPDATED_EVENT, handleUpdate);
    window.addEventListener(STUDENT_RESULTS_SYNCED_EVENT, handleUpdate);
    window.addEventListener(REWARDS_UPDATED_EVENT, handleUpdate);
    window.addEventListener(PROGRESS_SYNC_EVENT, handleUpdate);
    window.addEventListener(STUDENT_IDENTITY_UPDATED_EVENT, handleUpdate);
    return () => {
      window.removeEventListener(STUDENT_RESULTS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener(STUDENT_RESULTS_SYNCED_EVENT, handleUpdate);
      window.removeEventListener(REWARDS_UPDATED_EVENT, handleUpdate);
      window.removeEventListener(PROGRESS_SYNC_EVENT, handleUpdate);
      window.removeEventListener(STUDENT_IDENTITY_UPDATED_EVENT, handleUpdate);
    };
  }, [enabled, refresh]);

  return { leaderboards, loading };
}
