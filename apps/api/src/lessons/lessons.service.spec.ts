import { ForbiddenException } from '@nestjs/common';
import { LessonsService } from './lessons.service';
import { StudentAccessService } from '../common/student-access.service';
import { PrismaService } from '../database/prisma.service';

describe('LessonsService authorization', () => {
  const prisma = { lessonCompletion: { create: jest.fn() }, lesson: { findMany: jest.fn() } };
  const studentAccess = { resolveStudentForWrite: jest.fn() };
  let service: LessonsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new LessonsService(
      prisma as unknown as PrismaService,
      studentAccess as unknown as StudentAccessService,
    );
  });

  it('does not record a completion when the caller cannot resolve an authorized student', async () => {
    studentAccess.resolveStudentForWrite.mockRejectedValue(new ForbiddenException());

    await expect(
      service.completeLesson('lesson-id', { studentId: 'other-student' }, 'student-user'),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.lessonCompletion.create).not.toHaveBeenCalled();
  });
});
