import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { StudentAccessService } from '../common/student-access.service';
import { PrismaService } from '../database/prisma.service';
import { CreateAssessmentDto } from './dto';

@Injectable()
export class AssessmentsService {
  constructor(
    private prisma: PrismaService,
    private studentAccess: StudentAccessService,
  ) {}

  async create(data: CreateAssessmentDto, requesterId: string) {
    const studentId = await this.studentAccess.resolveStudentForWrite(
      requesterId,
      data.studentId,
    );
    return this.prisma.assessment.create({
      data: {
        studentId,
        type: data.type,
        levelAssigned: data.levelAssigned,
        score: data.score,
        feedback: data.feedback as Prisma.InputJsonValue,
      },
      select: {
        id: true,
        type: true,
        levelAssigned: true,
        score: true,
        feedback: true,
        createdAt: true,
      },
    });
  }

  async findByStudent(studentId: string, requesterId: string) {
    await this.studentAccess.assertCanReadStudent(studentId, requesterId);
    return this.prisma.assessment.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        type: true,
        levelAssigned: true,
        score: true,
        feedback: true,
        createdAt: true,
      },
    });
  }
}
