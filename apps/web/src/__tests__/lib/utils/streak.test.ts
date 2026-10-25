import { calculateStreaks } from '@/lib/utils/streak';
import { DailyActivityRecord } from '@/types/student';

function makeHistory(dates: string[], inactiveDates: string[] = []): DailyActivityRecord[] {
  return [...dates, ...inactiveDates].map((date) => ({
    date,
    lessonsCompleted: inactiveDates.includes(date) ? 0 : 1,
    minutesActive: inactiveDates.includes(date) ? 0 : 15,
  }));
}

describe('calculateStreaks', () => {
  beforeAll(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2024-09-04T12:00:00Z'));
  });

  afterAll(() => {
    jest.useRealTimers();
  });

  it('returns zeros for empty history', () => {
    expect(calculateStreaks([])).toEqual({ currentStreak: 0, longestStreak: 0, lastActiveDate: null });
  });

  it('returns zeros when all days are inactive', () => {
    const history = makeHistory([], ['2024-09-03', '2024-09-02']);
    expect(calculateStreaks(history)).toEqual({ currentStreak: 0, longestStreak: 0, lastActiveDate: null });
  });

  it('returns streak of 1 when only today is active', () => {
    expect(calculateStreaks(makeHistory(['2024-09-04']))).toEqual({
      currentStreak: 1,
      longestStreak: 1,
      lastActiveDate: '2024-09-04',
    });
  });

  it('calculates current streak of 3 for consecutive days ending today', () => {
    const result = calculateStreaks(makeHistory(['2024-09-02', '2024-09-03', '2024-09-04']));
    expect(result.currentStreak).toBe(3);
    expect(result.longestStreak).toBe(3);
  });

  it('breaks streak when gap exceeds 1 day', () => {
    // gap on 02 and 03 — only today (04) counts
    const result = calculateStreaks(makeHistory(['2024-09-01', '2024-09-04']));
    expect(result.currentStreak).toBe(1);
    expect(result.longestStreak).toBe(1);
  });

  it('resets currentStreak to 0 when last activity was 2+ days ago', () => {
    // today is 04, last active was 02
    const result = calculateStreaks(makeHistory(['2024-09-01', '2024-09-02']));
    expect(result.currentStreak).toBe(0);
    expect(result.longestStreak).toBe(2);
  });

  it('finds longest streak in the middle of history', () => {
    const result = calculateStreaks(
      makeHistory([
        '2024-08-20', '2024-08-21',                               // run of 2
        '2024-08-25', '2024-08-26', '2024-08-27', '2024-08-28',  // run of 4
        '2024-09-03', '2024-09-04',                               // current run of 2
      ])
    );
    expect(result.currentStreak).toBe(2);
    expect(result.longestStreak).toBe(4);
  });

  it('handles timezone edge: dates compared by calendar day not timestamp', () => {
    const history: DailyActivityRecord[] = [
      { date: '2024-09-03', lessonsCompleted: 1, minutesActive: 10 },
      { date: '2024-09-04', lessonsCompleted: 1, minutesActive: 10 },
    ];
    expect(calculateStreaks(history).currentStreak).toBe(2);
  });

  it('counts yesterday as part of current streak', () => {
    // last active = yesterday (03), today (04) has no record
    const result = calculateStreaks(makeHistory(['2024-09-01', '2024-09-02', '2024-09-03']));
    expect(result.currentStreak).toBe(3);
  });

  it('qualifies day with only minutesActive > 0 as active', () => {
    const history: DailyActivityRecord[] = [
      { date: '2024-09-03', lessonsCompleted: 0, minutesActive: 5 },
      { date: '2024-09-04', lessonsCompleted: 0, minutesActive: 10 },
    ];
    expect(calculateStreaks(history).currentStreak).toBe(2);
  });
});
