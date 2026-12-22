'use client';

import { useQuery } from '@tanstack/react-query';
import { fetcher } from '@/lib/api/client';

interface MeResponse {
  student?: { id: string };
}

/**
 * Resolves the current user's student record ID via GET /api/auth/me.
 */
export function useStudentId() {
  return useQuery({
    queryKey: ['auth', 'me', 'studentId'],
    queryFn: () => fetcher<MeResponse>('/api/auth/me'),
    staleTime: 10 * 60 * 1000,
    retry: 2,
    select: (data) => data.student?.id ?? null,
  });
}
