import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

jest.mock('@/hooks/useDashboard');
jest.mock('@/components/layout/DashboardLayout', () => ({
  DashboardLayout: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
jest.mock('@/components/student/StudentSidebar', () => ({ StudentSidebar: () => null }));
jest.mock('@/components/student/ProgressOverview', () => ({ ProgressOverview: () => null }));
jest.mock('@/components/student/TodaysPlan', () => ({ TodaysPlan: () => null }));
jest.mock('@/components/student/RecentPerformance', () => ({ RecentPerformance: () => null }));
jest.mock('@/components/student/WeakAreas', () => ({ WeakAreas: () => null }));
jest.mock('@/components/student/Achievements', () => ({ Achievements: () => null }));

import { useDashboard } from '@/hooks/useDashboard';
import StudentDashboardPage from '@/app/student/(protected)/dashboard/page';

const mockUseDashboard = useDashboard as jest.MockedFunction<typeof useDashboard>;

const baseData = {
  profile: {
    id: '1',
    fullName: 'Ahmad Test',
    email: 'ahmad@test.com',
    gradeLevel: 'Grade 3',
    joinDate: '2024-01-01',
  },
  progress: {
    totalLessonsCompleted: 12,
    totalLessons: 50,
    currentStreakDays: 5,
    longestStreakDays: 10,
    averageScore: 88,
    accuracyTrend: 'stable',
    lastAssessmentAt: null,
    lastActiveAt: '2024-09-04',
  },
  streaks: { currentStreak: 5, longestStreak: 10, lastActiveDate: '2024-09-04' },
  isLoading: false,
  errors: { profile: null, progress: null, streak: null },
  streakLoading: false,
  streakError: false,
  lastActiveDate: '2024-09-04',
  refetchStreak: jest.fn(),
  accuracyLoading: false,
  accuracyScore: 88,
  accuracyTrend: 'stable',
  lastAssessmentAt: null,
} satisfies ReturnType<typeof useDashboard>;

describe('StudentDashboard API Integration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseDashboard.mockReturnValue(baseData);
  });

  it('renders loading skeleton when data is fetching', () => {
    mockUseDashboard.mockReturnValue({
      ...baseData,
      isLoading: true,
      profile: null,
    });
    render(<StudentDashboardPage />);
    expect(screen.getByTestId('dashboard-skeleton')).toBeInTheDocument();
  });

  it('renders student name from API data', async () => {
    render(<StudentDashboardPage />);
    await waitFor(() => {
      expect(screen.getByText('Ahmad Test')).toBeInTheDocument();
    });
  });

  it('displays error card when profile fetch fails', () => {
    mockUseDashboard.mockReturnValue({
      ...baseData,
      profile: null,
      errors: { ...baseData.errors, profile: new Error('Unauthorized') },
    });
    render(<StudentDashboardPage />);
    expect(screen.getByText('Failed to load dashboard')).toBeInTheDocument();
    expect(screen.getByText('Unauthorized')).toBeInTheDocument();
  });

  it('shows progress error card when progress fetch fails', async () => {
    mockUseDashboard.mockReturnValue({
      ...baseData,
      progress: null,
      errors: { ...baseData.errors, progress: new Error('Not found') },
    });
    render(<StudentDashboardPage />);
    await waitFor(() => {
      expect(screen.getByText('Progress unavailable')).toBeInTheDocument();
    });
  });
});
