import { DailyActivityRecord } from '@/types/student';

export interface StreakResult {
  currentStreak: number;
  longestStreak: number;
  lastActiveDate: string | null;
}

function toUtcMidnight(dateStr: string): number {
  const [year, month, day] = dateStr.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
}

const ONE_DAY = 24 * 60 * 60 * 1000;

function isConsecutive(prev: number, curr: number): boolean {
  return curr - prev === ONE_DAY;
}

export function calculateStreaks(history: DailyActivityRecord[]): StreakResult {
  if (!history || history.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
  }

  const active = [...history]
    .filter((r) => r.lessonsCompleted > 0 || r.minutesActive > 0)
    .sort((a, b) => toUtcMidnight(a.date) - toUtcMidnight(b.date));

  if (active.length === 0) {
    return { currentStreak: 0, longestStreak: 0, lastActiveDate: null };
  }

  // Longest streak — single forward pass
  let longestStreak = 1;
  let run = 1;
  for (let i = 1; i < active.length; i++) {
    if (isConsecutive(toUtcMidnight(active[i - 1].date), toUtcMidnight(active[i].date))) {
      run++;
      if (run > longestStreak) longestStreak = run;
    } else {
      run = 1;
    }
  }

  // Current streak — walk backwards from the last active day
  const lastDate = toUtcMidnight(active[active.length - 1].date);
  const today = toUtcMidnight(new Date().toISOString().split('T')[0]);
  const isRecent = lastDate >= today - ONE_DAY;

  let currentStreak = 0;
  if (isRecent) {
    currentStreak = 1;
    for (let i = active.length - 1; i > 0; i--) {
      if (isConsecutive(toUtcMidnight(active[i - 1].date), toUtcMidnight(active[i].date))) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  return {
    currentStreak,
    longestStreak,
    lastActiveDate: active[active.length - 1].date,
  };
}
