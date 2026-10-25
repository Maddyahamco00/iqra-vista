'use client';

import useSWR from 'swr';
import { fetcher } from '@/lib/api/client';
import type { ProgressHistoryResponse } from '@/types/student';
import { calculateStreaks } from '@/lib/utils/streak';

const REFRESH_INTERVAL = 60000;

function getLookbackDate(days: number): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().split('T')[0];
}

export function useStreakData() {
  const from = getLookbackDate(90);

  const { data, error, isLoading, mutate } = useSWR<ProgressHistoryResponse>(
    `/api/v1/students/me/progress/history?from=${from}`,
    fetcher,
    { refreshInterval: REFRESH_INTERVAL, revalidateOnFocus: true }
  );

  const streaks = data
    ? calculateStreaks(data.records)
    : { currentStreak: 0, longestStreak: 0, lastActiveDate: null };

  return {
    ...streaks,
    history: data?.records ?? [],
    isLoading,
    isError: !!error,
    error: error instanceof Error ? error : null,
    mutate,
  };
}
