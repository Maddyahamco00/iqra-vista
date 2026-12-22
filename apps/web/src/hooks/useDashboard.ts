'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetcher } from '@/lib/api/client';
import { useStudentId } from './useStudentId';
import type { StudentDashboardData } from '@/types/student';

export function useDashboard() {
  const { data: studentId, isLoading: idLoading, error: idError } = useStudentId();
  const queryClient = useQueryClient();

  const dashboard = useQuery({
    queryKey: ['student', 'dashboard', studentId],
    queryFn: async () => {
      const data = await fetcher<StudentDashboardData>(`/api/students/${studentId}/dashboard`);

      // Seed sub-query caches so TodaysPlan / RecentPerformance / WeakAreas /
      // ProgressOverview components get instant data without extra network calls.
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

  const d = dashboard.data;

  return {
    // Profile-shaped data consumed by the page header
    profile: d
      ? { id: studentId!, fullName: d.name, email: '', gradeLevel: d.level, joinDate: '' }
      : null,

    // Progress-shaped data consumed by stat cards
    progress: d
      ? {
          totalLessonsCompleted: d.completedLessons,
          totalLessons: d.totalLessons,
          currentStreakDays: d.currentStreak,
          longestStreakDays: d.longestStreak,
          averageScore: d.accuracy,
          accuracyTrend: d.accuracyTrend,
          lastAssessmentAt: null,
          lastActiveAt: d.lastActiveAt,
        }
      : null,

    // Streak values
    streaks: {
      currentStreak: d?.currentStreak ?? 0,
      longestStreak: d?.longestStreak ?? 0,
      lastActiveDate: d?.lastActiveAt ?? null,
    },

    isLoading: idLoading || dashboard.isLoading,

    errors: {
      profile: (idError ?? dashboard.error) as Error | null,
      progress: dashboard.error as Error | null,
      streak: null,
    },

    streakLoading: idLoading || dashboard.isLoading,
    streakError: dashboard.isError,
    lastActiveDate: d?.lastActiveAt ?? null,
    refetchStreak: dashboard.refetch,

    accuracyLoading: idLoading || dashboard.isLoading,
    accuracyScore: d?.accuracy ?? 0,
    accuracyTrend: d?.accuracyTrend ?? 'stable',
    lastAssessmentAt: null,
  };
}
