import { ForbiddenException } from '@nestjs/common';
import { StudentAccessService } from '../common/student-access.service';
import { PrismaService } from '../database/prisma.service';
import { AiParentReportService } from './ai-parent-report.service';
import { AiPrincipalService } from './ai-principal.service';
import { AiProgressService } from './ai-progress.service';
import { AiTeacherService } from './ai-teacher.service';

describe('AI service authorization', () => {
  const access = {
    assertCanReadStudent: jest.fn(),
    assertAdmin: jest.fn(),
  };
  const prisma = {
    student: { findUnique: jest.fn() },
    progress: { findMany: jest.fn() },
    lessonCompletion: { count: jest.fn() },
    lesson: { count: jest.fn(), findMany: jest.fn() },
    assessment: { count: jest.fn() },
  };

  beforeEach(() => jest.clearAllMocks());

  it('checks student access before generating AI lessons or feedback', async () => {
    access.assertCanReadStudent.mockRejectedValue(new ForbiddenException());
    const service = new AiTeacherService(
      prisma as unknown as PrismaService,
      access as unknown as StudentAccessService,
    );

    await expect(service.generateLesson('other-student', 'student-user')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      service.provideFeedback('other-student', 'student-user', Buffer.from('audio'), 'verse'),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.student.findUnique).not.toHaveBeenCalled();
  });

  it('checks student access before reading progress or parent reports', async () => {
    access.assertCanReadStudent.mockRejectedValue(new ForbiddenException());
    const progressService = new AiProgressService(
      prisma as unknown as PrismaService,
      access as unknown as StudentAccessService,
    );
    const reportService = new AiParentReportService(
      prisma as unknown as PrismaService,
      access as unknown as StudentAccessService,
    );

    await expect(progressService.trackProgress('other-student', 'student-user')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(
      reportService.generateDailyReport('other-student', 'student-user'),
    ).rejects.toThrow(ForbiddenException);
    await expect(
      reportService.generateWeeklyReport('other-student', 'student-user'),
    ).rejects.toThrow(ForbiddenException);

    expect(prisma.progress.findMany).not.toHaveBeenCalled();
    expect(prisma.student.findUnique).not.toHaveBeenCalled();
  });

  it('checks the current database role before institution analytics', async () => {
    access.assertAdmin.mockRejectedValue(new ForbiddenException());
    const service = new AiPrincipalService(
      prisma as unknown as PrismaService,
      access as unknown as StudentAccessService,
    );

    await expect(service.getInstitutionAnalytics('student-user')).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.student.findUnique).not.toHaveBeenCalled();
    expect(prisma.lesson.count).not.toHaveBeenCalled();
  });
});
