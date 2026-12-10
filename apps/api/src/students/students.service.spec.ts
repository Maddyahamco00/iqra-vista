import { ForbiddenException } from '@nestjs/common';
import { StudentsService } from './students.service';
import { StudentAccessService } from '../common/student-access.service';
import { PrismaService } from '../database/prisma.service';
import { TodayPlanLoader } from './today-plan.loader';
import { UpdateStudentDto } from './dto';

describe('StudentsService authorization and field allowlist', () => {
  const prisma = { student: { findUnique: jest.fn(), update: jest.fn(), findMany: jest.fn() } };
  const access = {
    assertCanReadStudent: jest.fn(),
    assertCanWriteStudent: jest.fn(),
    assertAdmin: jest.fn(),
  };
  let service: StudentsService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new StudentsService(
      prisma as unknown as PrismaService,
      {} as TodayPlanLoader,
      access as unknown as StudentAccessService,
    );
  });

  it('checks ownership before reading a student profile', async () => {
    access.assertCanReadStudent.mockRejectedValue(new ForbiddenException());

    await expect(service.findOne('other-student', 'student-user')).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.student.findUnique).not.toHaveBeenCalled();
  });

  it('checks ownership before updating and persists only allowed profile fields', async () => {
    access.assertCanWriteStudent.mockResolvedValue(undefined);
    prisma.student.update.mockResolvedValue({ id: 'student-id' });
    const payload = {
      age: 12,
      learningGoal: 'Practice recitation',
      userId: 'attacker-user',
      parentId: 'attacker-parent',
      currentLevel: 'EXPERT',
    } as unknown as UpdateStudentDto;

    await service.update('student-id', 'student-user', payload);

    expect(prisma.student.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'student-id' },
        data: { age: 12, learningGoal: 'Practice recitation' },
        select: expect.not.objectContaining({ userId: true, parentId: true }),
      }),
    );
  });

  it('requires administrator access to list all students', async () => {
    access.assertAdmin.mockRejectedValue(new ForbiddenException());

    await expect(service.findAll('student-user')).rejects.toThrow(ForbiddenException);
    expect(prisma.student.findMany).not.toHaveBeenCalled();
  });
});
