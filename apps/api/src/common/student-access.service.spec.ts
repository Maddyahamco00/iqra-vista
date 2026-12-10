import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { StudentAccessService } from './student-access.service';
import { PrismaService } from '../database/prisma.service';

describe('StudentAccessService', () => {
  const prisma = {
    student: { findUnique: jest.fn() },
    user: { findUnique: jest.fn() },
  };
  let service: StudentAccessService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new StudentAccessService(prisma as unknown as PrismaService);
  });

  it('allows a student to read their own record', async () => {
    prisma.student.findUnique.mockResolvedValue({ userId: 'student-user', parent: null });
    prisma.user.findUnique.mockResolvedValue({ role: UserRole.STUDENT });

    await expect(service.assertCanReadStudent('student-id', 'student-user')).resolves.toBeUndefined();
  });

  it('denies a student access to another student', async () => {
    prisma.student.findUnique.mockResolvedValue({ userId: 'other-user', parent: null });
    prisma.user.findUnique.mockResolvedValue({ role: UserRole.STUDENT });

    await expect(service.assertCanReadStudent('other-student', 'student-user')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows only the linked parent to read a child record', async () => {
    prisma.student.findUnique.mockResolvedValue({
      userId: 'student-user',
      parent: { userId: 'parent-user' },
    });
    prisma.user.findUnique.mockResolvedValue({ role: UserRole.PARENT });

    await expect(service.assertCanReadStudent('student-id', 'parent-user')).resolves.toBeUndefined();
    await expect(service.assertCanReadStudent('student-id', 'unrelated-parent')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('does not allow a parent to write to a linked child record', async () => {
    prisma.student.findUnique.mockResolvedValue({ userId: 'student-user' });
    prisma.user.findUnique.mockResolvedValue({ role: UserRole.PARENT });

    await expect(service.assertCanWriteStudent('student-id', 'parent-user')).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('allows admin access only when the current database role is admin', async () => {
    prisma.student.findUnique.mockResolvedValue({ userId: 'student-user', parent: null });
    prisma.user.findUnique.mockResolvedValue({ role: UserRole.ADMIN });

    await expect(service.assertCanReadStudent('student-id', 'admin-user')).resolves.toBeUndefined();

    prisma.user.findUnique.mockResolvedValue({ role: UserRole.STUDENT });
    await expect(service.assertAdmin('admin-user')).rejects.toThrow(ForbiddenException);
  });

  it('rejects access when the requester no longer exists', async () => {
    prisma.student.findUnique.mockResolvedValue({ userId: 'student-user', parent: null });
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(service.assertCanReadStudent('student-id', 'deleted-user')).rejects.toThrow(
      UnauthorizedException,
    );
  });
});
