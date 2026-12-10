import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { StudentAccessService } from '../common/student-access.service';
import { PrismaService } from '../database/prisma.service';
import { CreateProgressDto } from './dto';

@Injectable()
export class ProgressService {
  constructor(
    private prisma: PrismaService,
    private studentAccess: StudentAccessService,
  ) {}

  async recordProgress(studentId: string, body: CreateProgressDto, requesterId: string) {
    await this.studentAccess.assertCanWriteStudent(studentId, requesterId);
    return this.prisma.progress.create({
      data: {
        studentId,
        category: body.category,
        score: body.score,
        details: body.details as Prisma.InputJsonValue,
      },
      select: { id: true, category: true, score: true, createdAt: true },
    });
  }

  async getProgress(studentId: string, requesterId: string) {
    await this.studentAccess.assertCanReadStudent(studentId, requesterId);
    return this.prisma.progress.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      select: { id: true, category: true, score: true, createdAt: true },
    });
  }
}
