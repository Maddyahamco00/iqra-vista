'use client';

import { useQuery } from '@tanstack/react-query';
import { fetcher } from '@/lib/api/client';
import { calculateStreaks } from '@/lib/utils/streak';
import type { ProgressHistoryResponse } from '@/types/student';

function getLookbackDate(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().split('T')[0];
}

export function useStreakData() {
  const from = getLookbackDate(90);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['student', 'streak-history', from],
    queryFn: () =>
      fetcher<ProgressHistoryResponse>(`/api/students/me/progress/history?from=${from}`),
    staleTime: 60 * 1000,
    refetchInterval: 60 * 1000,
    retry: 2,
  });

  const streaks = data
    ? calculateStreaks(data.records)
    : { currentStreak: 0, longestStreak: 0, lastActiveDate: null };

  return {
    ...streaks,
    history: data?.records ?? [],
    isLoading,
    isError,
    error: error as Error | null,
    refetch,
  };
}
