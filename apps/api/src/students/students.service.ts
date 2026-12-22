import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { calculateStreakFromDates } from './streak.utils';
import { TodayPlanLoader } from './today-plan.loader';
import { generateTodayPlan } from './today-plan.algorithm';
import { StudentAccessService } from '../common/student-access.service';
import { UpdateStudentDto } from './dto';

@Injectable()
export class StudentsService {
  constructor(
    private prisma: PrismaService,
    private todayPlanLoader: TodayPlanLoader,
    private studentAccess: StudentAccessService,
  ) {}

  async findAll(requesterId: string) {
    await this.studentAccess.assertAdmin(requesterId);
    return this.prisma.student.findMany({
      select: {
        id: true,
        age: true,
        currentLevel: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true } },
        progress: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { category: true, score: true, createdAt: true },
        },
      },
    });
  }

  async findOne(id: string, requesterId: string) {
    await this.studentAccess.assertCanReadStudent(id, requesterId);
    return this.prisma.student.findUnique({
      where: { id },
      select: {
        id: true,
        age: true,
        currentLevel: true,
        learningGoal: true,
        preferredTime: true,
        createdAt: true,
        user: { select: { id: true, name: true, email: true, avatar: true } },
        progress: {
          orderBy: { createdAt: 'desc' },
          take: 50,
          select: { category: true, score: true, createdAt: true },
        },
        assessments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { type: true, levelAssigned: true, score: true, feedback: true, createdAt: true },
        },
        lessonsCompleted: {
          orderBy: { completedAt: 'desc' },
          take: 50,
          select: {
            score: true,
            completedAt: true,
            lesson: { select: { id: true, title: true, type: true, level: true } },
          },
        },
      },
    });
  }

  async getDashboard(id: string, requesterId: string) {
    await this.studentAccess.assertCanReadStudent(id, requesterId);

    const [student, totalLessons] = await Promise.all([
      this.prisma.student.findUnique({
        where: { id },
        select: {
          currentLevel: true,
          user: { select: { name: true } },
          progress: {
            orderBy: { createdAt: 'desc' },
            take: 90,
            select: { createdAt: true, score: true, category: true },
          },
          assessments: {
            orderBy: { createdAt: 'desc' },
            take: 20,
            select: { score: true, createdAt: true },
          },
          lessonsCompleted: {
            select: { completedAt: true },
          },
          _count: { select: { lessonsCompleted: true } },
        },
      }),
      this.prisma.lesson.count(),
    ]);

    if (!student) throw new NotFoundException('Student not found');

    // ── Streak ────────────────────────────────────────────────────────────
    const dates = Array.from(
      new Set(student.progress.map((p) => p.createdAt.toISOString().split('T')[0])),
    ).sort().reverse();
    const { currentStreak, longestStreak } = calculateStreakFromDates(dates);

    // ── Accuracy & trend ─────────────────────────────────────────────────
    const scored = student.assessments.filter((a) => a.score !== null);
    const avgOf = (items: typeof scored) =>
      items.length === 0
        ? 0
        : Math.round(items.reduce((s, a) => s + (a.score as number), 0) / items.length);
    const accuracy = avgOf(scored.slice(0, 10));
    const priorAccuracy = avgOf(scored.slice(10, 20));
    const delta = accuracy - priorAccuracy;
    const accuracyTrend: 'up' | 'down' | 'stable' =
      scored.length < 10 ? 'stable' : delta > 2 ? 'up' : delta < -2 ? 'down' : 'stable';

    // ── Practice minutes (last 30 days of progress entries × 15 min each) ─
    const since30 = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const practiceMinutes =
      student.progress.filter((p) => p.createdAt >= since30).length * 15;

    // ── Last active ───────────────────────────────────────────────────────
    const lastActiveAt =
      student.lessonsCompleted.reduce<Date | null>((latest, lc) => {
        return !latest || lc.completedAt > latest ? lc.completedAt : latest;
      }, null)?.toISOString() ?? null;

    // ── Progress breakdown (last 30 days, per category) ───────────────────
    const COLORS: Record<string, string> = {
      READING: '#1455B8',
      TAJWEED: '#16A6A0',
      MEMORIZATION: '#18A96B',
      FLUENCY: '#D9A441',
    };
    const catMap = new Map<string, { total: number; count: number }>();
    for (const p of student.progress.filter((p) => p.createdAt >= since30)) {
      const b = catMap.get(p.category) ?? { total: 0, count: 0 };
      b.total += p.score;
      b.count += 1;
      catMap.set(p.category, b);
    }
    const progressBreakdown = ['READING', 'TAJWEED', 'MEMORIZATION', 'FLUENCY'].map((cat) => {
      const d = catMap.get(cat);
      return { label: cat.charAt(0) + cat.slice(1).toLowerCase(), value: d ? Math.round(d.total / d.count) : 0, color: COLORS[cat] };
    });
    const nonZero = progressBreakdown.filter((b) => b.value > 0);
    const overallData = catMap.get('OVERALL');
    const overallScore = overallData
      ? Math.round(overallData.total / overallData.count)
      : nonZero.length > 0
        ? Math.round(nonZero.reduce((s, b) => s + b.value, 0) / nonZero.length)
        : 0;

    return {
      name: student.user.name,
      level: student.currentLevel,
      currentStreak,
      longestStreak,
      totalLessons,
      completedLessons: student._count.lessonsCompleted,
      practiceMinutes,
      accuracy,
      accuracyTrend,
      lastActiveAt,
      recentProgress: student.progress.slice(0, 7).map((p) => ({
        date: p.createdAt.toISOString().split('T')[0],
        score: p.score,
        category: p.category,
      })),
      progressBreakdown,
      overallScore,
    };
  }

  async update(id: string, requesterId: string, data: UpdateStudentDto) {
    await this.studentAccess.assertCanWriteStudent(id, requesterId);
    const updated = await this.prisma.student.update({
      where: { id },
      data: {
        ...(data.age !== undefined && { age: data.age }),
        ...(data.learningGoal !== undefined && { learningGoal: data.learningGoal }),
        ...(data.preferredTime !== undefined && { preferredTime: data.preferredTime }),
      },
      select: {
        id: true,
        age: true,
        currentLevel: true,
        learningGoal: true,
        preferredTime: true,
      },
    });
    return updated;
  }

  // ── /me routes — resolve student by JWT userId ──────────────────────────

  async getMe(userId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      include: { user: { select: { name: true, email: true, avatar: true } } },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    return {
      id: student.id,
      fullName: student.user.name,
      email: student.user.email,
      avatarUrl: student.user.avatar ?? null,
      gradeLevel: student.currentLevel,
      joinDate: student.createdAt.toISOString(),
    };
  }

  async getMeProgress(userId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      select: {
        id: true,
        progress: { select: { category: true, createdAt: true } },
        lessonsCompleted: { select: { completedAt: true } },
        // Fetch last 20 assessments so we can split into two windows of 10
        assessments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          select: { score: true, createdAt: true },
        },
      },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    const totalLessons = await this.prisma.lesson.count();
    const totalLessonsCompleted = student.lessonsCompleted.length;

    // ── Accuracy: weighted average of last 10 non-null scored assessments ──
    const scored = student.assessments.filter((a) => a.score !== null);
    const recent10 = scored.slice(0, 10);
    const prior10  = scored.slice(10, 20);

    const avgOf = (items: typeof recent10): number =>
      items.length === 0
        ? 0
        : Math.round(items.reduce((s, a) => s + (a.score as number), 0) / items.length);

    const averageScore    = avgOf(recent10);
    const priorAvgScore   = avgOf(prior10);
    const delta           = averageScore - priorAvgScore;
    const accuracyTrend: 'up' | 'down' | 'stable' =
      prior10.length === 0 ? 'stable' : delta > 2 ? 'up' : delta < -2 ? 'down' : 'stable';

    const lastAssessmentAt =
      scored.length > 0 ? scored[0].createdAt.toISOString() : null;

    // ── Streak ──────────────────────────────────────────────────────────────
    const lastCompletion = student.lessonsCompleted.reduce<Date | null>((latest, lc) => {
      return !latest || lc.completedAt > latest ? lc.completedAt : latest;
    }, null);

    const dates = Array.from(new Set(
      student.progress.map((p) => p.createdAt.toISOString().split('T')[0]),
    )).sort().reverse();

    const { currentStreak, longestStreak } = calculateStreakFromDates(dates);

    return {
      totalLessonsCompleted,
      totalLessons,
      currentStreakDays: currentStreak,
      longestStreakDays: longestStreak,
      averageScore,
      accuracyTrend,
      lastAssessmentAt,
      lastActiveAt: lastCompletion ? lastCompletion.toISOString() : null,
    };
  }

  async getMeProgressHistory(userId: string, from: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    const fromDate = from ? new Date(from) : new Date(Date.now() - 90 * 24 * 60 * 60 * 1000);
    const toDate = new Date();

    // Fetch all progress entries in range (each entry ≈ 15 min of practice)
    const progressEntries = await this.prisma.progress.findMany({
      where: { studentId: student.id, createdAt: { gte: fromDate, lte: toDate } },
      select: { createdAt: true },
    });

    // Fetch all lesson completions in range
    const completions = await this.prisma.lessonCompletion.findMany({
      where: { studentId: student.id, completedAt: { gte: fromDate, lte: toDate } },
      select: { completedAt: true },
    });

    // Aggregate into per-day buckets
    const buckets = new Map<string, { lessonsCompleted: number; minutesActive: number }>();

    for (const entry of progressEntries) {
      const date = entry.createdAt.toISOString().split('T')[0];
      const bucket = buckets.get(date) ?? { lessonsCompleted: 0, minutesActive: 0 };
      bucket.minutesActive += 15; // each progress entry ≈ 15 min
      buckets.set(date, bucket);
    }

    for (const lc of completions) {
      const date = lc.completedAt.toISOString().split('T')[0];
      const bucket = buckets.get(date) ?? { lessonsCompleted: 0, minutesActive: 0 };
      bucket.lessonsCompleted += 1;
      buckets.set(date, bucket);
    }

    const records = Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, vals]) => ({ date, ...vals }));

    return {
      records,
      from: fromDate.toISOString().split('T')[0],
      to: toDate.toISOString().split('T')[0],
    };
  }

  // ── Today's Plan ─────────────────────────────────────────────────────────

  async getMeTodayPlan(userId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      select: { id: true, currentLevel: true, lessonsCompleted: { select: { lessonId: true } } },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    const completedIds = new Set(student.lessonsCompleted.map((lc) => lc.lessonId));

    // Fetch all lessons at student's level ordered by curriculum order
    const lessons = await this.prisma.lesson.findMany({
      where: { level: student.currentLevel },
      orderBy: { order: 'asc' },
      select: { id: true, title: true, type: true },
    });

    // Split into incomplete (next up) and recently completed (for review)
    const incomplete = lessons.filter((l) => !completedIds.has(l.id)).slice(0, 4);
    const recentCompleted = lessons.filter((l) => completedIds.has(l.id)).slice(-1);

    const tasks = [...recentCompleted, ...incomplete].map((l) => ({
      id: l.id,
      title: l.title,
      type: l.type.toLowerCase() as string,
      completed: completedIds.has(l.id),
    }));

    return { tasks, level: student.currentLevel };
  }

  // ── Recent Performance ────────────────────────────────────────────────────

  async getMeRecentPerformance(userId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    // Last 28 days of progress entries
    const since = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000);
    const entries = await this.prisma.progress.findMany({
      where: { studentId: student.id, createdAt: { gte: since } },
      orderBy: { createdAt: 'asc' },
      select: { score: true, createdAt: true, category: true },
    });

    // Aggregate by day — average score across all entries that day
    const dayMap = new Map<string, { total: number; count: number }>();
    for (const e of entries) {
      const day = e.createdAt.toISOString().split('T')[0];
      const bucket = dayMap.get(day) ?? { total: 0, count: 0 };
      bucket.total += e.score;
      bucket.count += 1;
      dayMap.set(day, bucket);
    }

    const points = Array.from(dayMap.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-7) // last 7 active days
      .map(([date, { total, count }]) => ({
        day: new Date(date + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short' }),
        score: Math.round(total / count),
        date,
      }));

    // Week-over-week delta: compare last 7 active days avg vs prior 7
    const allDays = Array.from(dayMap.entries()).sort(([a], [b]) => a.localeCompare(b));
    const last7 = allDays.slice(-7);
    const prev7 = allDays.slice(-14, -7);
    const avg = (days: typeof allDays) =>
      days.length === 0
        ? 0
        : Math.round(days.reduce((s, [, v]) => s + v.total / v.count, 0) / days.length);
    const weekDelta = avg(last7) - avg(prev7);

    return { points, weekDelta };
  }

  // ── Weak Areas ────────────────────────────────────────────────────────────

  async getMeWeakAreas(userId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    // Last 30 days of progress per category
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const entries = await this.prisma.progress.findMany({
      where: { studentId: student.id, createdAt: { gte: since }, category: { not: 'OVERALL' as any } },
      select: { category: true, score: true },
    });

    // Average score per category
    const catMap = new Map<string, { total: number; count: number }>();
    for (const e of entries) {
      const bucket = catMap.get(e.category) ?? { total: 0, count: 0 };
      bucket.total += e.score;
      bucket.count += 1;
      catMap.set(e.category, bucket);
    }

    const RECOMMENDATIONS: Record<string, string> = {
      READING: 'Practice reading fluency with short Surahs',
      TAJWEED: 'Review Tajweed rules in the lesson library',
      MEMORIZATION: 'Use spaced repetition for new verses',
      FLUENCY: 'Record yourself and compare to the reference',
    };

    const weakAreas = Array.from(catMap.entries())
      .map(([cat, { total, count }]) => ({
        area: cat.charAt(0) + cat.slice(1).toLowerCase(),
        avgScore: Math.round(total / count),
        severity: total / count < 60 ? 'high' : 'medium',
        recommendation: RECOMMENDATIONS[cat] ?? 'Keep practising',
      }))
      .filter((a) => a.avgScore < 80) // only show areas that need work
      .sort((a, b) => a.avgScore - b.avgScore) // worst first
      .slice(0, 3);

    return { weakAreas };
  }

  // ── Progress Breakdown (per category) ─────────────────────────────────────

  async getMeProgressBreakdown(userId: string) {
    const student = await this.prisma.student.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!student) throw new NotFoundException('Student profile not found');

    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const entries = await this.prisma.progress.findMany({
      where: { studentId: student.id, createdAt: { gte: since } },
      select: { category: true, score: true },
    });

    const catMap = new Map<string, { total: number; count: number }>();
    for (const e of entries) {
      const bucket = catMap.get(e.category) ?? { total: 0, count: 0 };
      bucket.total += e.score;
      bucket.count += 1;
      catMap.set(e.category, bucket);
    }

    const DISPLAY_CATEGORIES = ['READING', 'TAJWEED', 'MEMORIZATION', 'FLUENCY'];
    const COLORS: Record<string, string> = {
      READING: '#1455B8',
      TAJWEED: '#16A6A0',
      MEMORIZATION: '#18A96B',
      FLUENCY: '#D9A441',
    };

    const breakdown = DISPLAY_CATEGORIES.map((cat) => {
      const data = catMap.get(cat);
      return {
        label: cat.charAt(0) + cat.slice(1).toLowerCase(),
        value: data ? Math.round(data.total / data.count) : 0,
        color: COLORS[cat],
      };
    });

    const overallData = catMap.get('OVERALL');
    const nonZero = breakdown.filter((b) => b.value > 0);
    const overall =
      overallData
        ? Math.round(overallData.total / overallData.count)
        : nonZero.length > 0
          ? Math.round(nonZero.reduce((s, b) => s + b.value, 0) / nonZero.length)
          : 0;

    return { breakdown, overall };
  }

  async getTodayPlan(studentId: string, requesterId: string): Promise<any> {
    await this.studentAccess.assertCanReadStudent(studentId, requesterId);
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: { id: true },
    });

    if (!student) {
      throw new NotFoundException('Student not found.');
    }

    const now = new Date();
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()))
      .toISOString()
      .slice(0, 10);

    const input = await this.todayPlanLoader.load(student.id, date);
    return generateTodayPlan(input);
  }
}
