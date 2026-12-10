import { Injectable } from '@nestjs/common';
import { StudentAccessService } from '../common/student-access.service';
import { PrismaService } from '../database/prisma.service';
import { CompleteLessonDto } from './dto';

@Injectable()
export class LessonsService {
  constructor(
    private prisma: PrismaService,
    private studentAccess: StudentAccessService,
  ) {}

  async findAll(level?: string) {
    const where = level ? { level: level as any } : {};
    return this.prisma.lesson.findMany({ where, orderBy: { order: 'asc' } });
  }

  async findOne(id: string) {
    return this.prisma.lesson.findUnique({ where: { id } });
  }

  async completeLesson(lessonId: string, body: CompleteLessonDto, requesterId: string) {
    const studentId = await this.studentAccess.resolveStudentForWrite(
      requesterId,
      body.studentId,
    );
    return this.prisma.lessonCompletion.create({
      data: { studentId, lessonId, score: body.score },
      select: {
        id: true,
        studentId: true,
        lessonId: true,
        score: true,
        completedAt: true,
      },
    });
  }
}
