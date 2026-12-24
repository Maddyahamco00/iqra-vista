'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetcher } from '@/lib/api/client';
import { useStudentId } from './useStudentId';
import { useStreakData } from '@/lib/hooks/useStreakData';
import type { StudentDashboardData } from '@/types/student';

export function useDashboard() {
  const { data: studentId, isLoading: idLoading, error: idError } = useStudentId();
  const queryClient = useQueryClient();

  const dashboard = useQuery({
    queryKey: ['student', 'dashboard', studentId],
    queryFn: async () => {
      const data = await fetcher<StudentDashboardData>(`/api/students/${studentId}/dashboard`);

      // Seed sub-query caches so ProgressOverview gets instant data.
      queryClient.setQueryData(['student', 'progress-breakdown'], {
        breakdown: data.progressBreakdown,
        overall: data.overallScore,
      });

      return data;
    },
    enabled: !!studentId,
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });

  // Live streak — refetches every 60 s so completing a lesson updates the flame.
  const streak = useStreakData();

  const d = dashboard.data;

  return {
    profile: d
      ? { id: studentId!, fullName: d.name, email: '', gradeLevel: d.level, joinDate: '' }
      : null,

    progress: d
      ? {
          totalLessonsCompleted: d.completedLessons,
          totalLessons: d.totalLessons,
          currentStreakDays: streak.currentStreak,
          longestStreakDays: streak.longestStreak,
          averageScore: d.accuracy,
          accuracyTrend: d.accuracyTrend,
          lastAssessmentAt: null,
          lastActiveAt: streak.lastActiveDate,
        }
      : null,

    // Always sourced from live history, not the snapshot
    streaks: {
      currentStreak: streak.currentStreak,
      longestStreak: streak.longestStreak,
      lastActiveDate: streak.lastActiveDate,
    },

    isLoading: idLoading || dashboard.isLoading,

    errors: {
      profile: (idError ?? dashboard.error) as Error | null,
      progress: dashboard.error as Error | null,
      streak: streak.error,
    },

    streakLoading: streak.isLoading,
    streakError: streak.isError,
    lastActiveDate: streak.lastActiveDate,
    refetchStreak: streak.refetch,

    accuracyLoading: idLoading || dashboard.isLoading,
    accuracyScore: d?.accuracy ?? 0,
    accuracyTrend: d?.accuracyTrend ?? 'stable',
    lastAssessmentAt: null,
  };
}
