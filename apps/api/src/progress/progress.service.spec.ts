import { ForbiddenException } from '@nestjs/common';
import { ProgressService } from './progress.service';
import { StudentAccessService } from '../common/student-access.service';
import { PrismaService } from '../database/prisma.service';

describe('ProgressService authorization', () => {
  const prisma = { progress: { create: jest.fn(), findMany: jest.fn() } };
  const studentAccess = { assertCanReadStudent: jest.fn(), assertCanWriteStudent: jest.fn() };
  let service: ProgressService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new ProgressService(
      prisma as unknown as PrismaService,
      studentAccess as unknown as StudentAccessService,
    );
  });

  it('does not return progress before ownership is verified', async () => {
    studentAccess.assertCanReadStudent.mockRejectedValue(new ForbiddenException());

    await expect(service.getProgress('other-student', 'student-user')).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.progress.findMany).not.toHaveBeenCalled();
  });

  it('does not create progress before write authorization is verified', async () => {
    studentAccess.assertCanWriteStudent.mockRejectedValue(new ForbiddenException());

    await expect(
      service.recordProgress(
        'other-student',
        { category: 'READING', score: 90 },
        'student-user',
      ),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.progress.create).not.toHaveBeenCalled();
  });
});
