import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class StudentAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async assertCanReadStudent(studentId: string, requesterId: string): Promise<void> {
    const [student, requester] = await Promise.all([
      this.prisma.student.findUnique({
        where: { id: studentId },
        select: { userId: true, parent: { select: { userId: true } } },
      }),
      this.prisma.user.findUnique({
        where: { id: requesterId },
        select: { role: true },
      }),
    ]);

    if (!requester) {
      throw new UnauthorizedException();
    }
    if (!student) {
      throw new NotFoundException('Student not found');
    }

    const isStudentOwner = requester.role === UserRole.STUDENT && student.userId === requesterId;
    const isLinkedParent =
      requester.role === UserRole.PARENT && student.parent?.userId === requesterId;

    if (requester.role !== UserRole.ADMIN && !isStudentOwner && !isLinkedParent) {
      throw new ForbiddenException('You do not have permission to access this student.');
    }
  }

  async assertCanWriteStudent(studentId: string, requesterId: string): Promise<void> {
    const [student, requester] = await Promise.all([
      this.prisma.student.findUnique({
        where: { id: studentId },
        select: { userId: true },
      }),
      this.prisma.user.findUnique({
        where: { id: requesterId },
        select: { role: true },
      }),
    ]);

    if (!requester) {
      throw new UnauthorizedException();
    }
    if (!student) {
      throw new NotFoundException('Student not found');
    }

    const isStudentOwner = requester.role === UserRole.STUDENT && student.userId === requesterId;
    if (requester.role !== UserRole.ADMIN && !isStudentOwner) {
      throw new ForbiddenException('You do not have permission to modify this student.');
    }
  }

  async assertAdmin(requesterId: string): Promise<void> {
    const requester = await this.prisma.user.findUnique({
      where: { id: requesterId },
      select: { role: true },
    });

    if (!requester) {
      throw new UnauthorizedException();
    }
    if (requester.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Administrator access is required.');
    }
  }

  async resolveStudentForWrite(requesterId: string, targetStudentId?: string): Promise<string> {
    const requester = await this.prisma.user.findUnique({
      where: { id: requesterId },
      select: { role: true, student: { select: { id: true } } },
    });
    if (!requester) {
      throw new UnauthorizedException();
    }

    if (requester.role === UserRole.ADMIN) {
      if (!targetStudentId) {
        throw new ForbiddenException('An administrator must specify the target student.');
      }
      await this.assertCanWriteStudent(targetStudentId, requesterId);
      return targetStudentId;
    }
    if (requester.role !== UserRole.STUDENT || !requester.student) {
      throw new ForbiddenException('A student profile is required for this operation.');
    }
    if (targetStudentId && targetStudentId !== requester.student.id) {
      throw new ForbiddenException('You do not have permission to modify this student.');
    }
    return requester.student.id;
  }
}
