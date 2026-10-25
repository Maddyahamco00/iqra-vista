'use client';

import useSWR from 'swr';
import { fetcher } from '@/lib/api/client';
import type { StudentProfile, LearningProgress, Assignment, ActivityItem } from '@/types/student';

const REFRESH_INTERVAL = 30000;

export function useStudentDashboard() {
  const { data: profile, error: profileError, isLoading: profileLoading } = useSWR<StudentProfile>(
    '/api/v1/students/me',
    fetcher,
    { refreshInterval: REFRESH_INTERVAL }
  );

  const { data: progress, error: progressError, isLoading: progressLoading } = useSWR<LearningProgress>(
    profile ? '/api/v1/students/me/progress' : null,
    fetcher,
    { refreshInterval: REFRESH_INTERVAL }
  );

  const { data: assignments, error: assignmentsError, isLoading: assignmentsLoading } = useSWR<Assignment[]>(
    profile ? '/api/v1/students/me/assignments?status=active' : null,
    fetcher,
    { refreshInterval: REFRESH_INTERVAL }
  );

  const { data: activity, error: activityError, isLoading: activityLoading } = useSWR<ActivityItem[]>(
    profile ? '/api/v1/students/me/activity?limit=5' : null,
    fetcher,
    { refreshInterval: REFRESH_INTERVAL }
  );

  return {
    profile,
    progress,
    assignments: assignments ?? [],
    activity: activity ?? [],
    isLoading: profileLoading || progressLoading || assignmentsLoading || activityLoading,
    isError: !!(profileError || progressError || assignmentsError || activityError),
    errors: {
      profile: profileError as Error | undefined,
      progress: progressError as Error | undefined,
      assignments: assignmentsError as Error | undefined,
      activity: activityError as Error | undefined,
    },
  };
}
