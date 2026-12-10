import { ForbiddenException } from '@nestjs/common';
import { AssessmentsService } from './assessments.service';
import { StudentAccessService } from '../common/student-access.service';
import { PrismaService } from '../database/prisma.service';

describe('AssessmentsService authorization', () => {
  const prisma = { assessment: { create: jest.fn(), findMany: jest.fn() } };
  const studentAccess = {
    assertCanReadStudent: jest.fn(),
    resolveStudentForWrite: jest.fn(),
  };
  let service: AssessmentsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AssessmentsService(
      prisma as unknown as PrismaService,
      studentAccess as unknown as StudentAccessService,
    );
  });

  it('checks ownership before reading assessment history', async () => {
    studentAccess.assertCanReadStudent.mockRejectedValue(new ForbiddenException());

    await expect(service.findByStudent('other-student', 'student-user')).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.assessment.findMany).not.toHaveBeenCalled();
  });

  it('derives the target student and allowlists assessment fields on create', async () => {
    studentAccess.resolveStudentForWrite.mockResolvedValue('owned-student');
    prisma.assessment.create.mockResolvedValue({ id: 'assessment-id' });
    const dto = {
      type: 'INITIAL',
      score: 80,
      studentId: 'owned-student',
      feedback: { summary: 'Good progress' },
    } as const;

    await service.create(dto, 'student-user');

    expect(prisma.assessment.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          studentId: 'owned-student',
          type: 'INITIAL',
          score: 80,
        }),
        select: expect.not.objectContaining({ audioUrl: true, studentId: true }),
      }),
    );
  });
});
