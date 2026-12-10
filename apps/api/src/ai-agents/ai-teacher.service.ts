import { Injectable } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';
import { StudentAccessService } from '../common/student-access.service';

export interface LessonPlan {
  lessonId: string;
  title: string;
  type: string;
  content: string;
  exercises: Exercise[];
  estimatedTime: number;
}

interface Exercise {
  id: string;
  type: 'listen' | 'repeat' | 'recite' | 'quiz';
  content: string;
  answer?: string;
}

@Injectable()
export class AiTeacherService {
  constructor(
    private prisma: PrismaService,
    private studentAccess: StudentAccessService,
  ) {}

  async generateLesson(studentId: string, requesterId: string): Promise<LessonPlan> {
    await this.studentAccess.assertCanReadStudent(studentId, requesterId);
    const student = await this.prisma.student.findUnique({
      where: { id: studentId },
      select: {
        currentLevel: true,
        progress: { select: { category: true, score: true } },
        lessonsCompleted: { select: { lessonId: true } },
      },
    });

    // TODO: Use AI model to generate personalized lesson
    // Mock lesson for MVP
    const lesson: LessonPlan = {
      lessonId: 'lesson-001',
      title: 'Surah Al-Fatihah - Verse 1',
      type: 'READING',
      content: 'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ',
      exercises: [
        { id: 'ex-1', type: 'listen', content: 'Listen to the correct recitation' },
        { id: 'ex-2', type: 'repeat', content: 'Repeat after the teacher' },
        { id: 'ex-3', type: 'recite', content: 'Recite the verse independently' },
      ],
      estimatedTime: 15,
    };

    return lesson;
  }

  async provideFeedback(
    studentId: string,
    requesterId: string,
    audioData: Buffer,
    verseId: string,
  ) {
    await this.studentAccess.assertCanReadStudent(studentId, requesterId);
    // TODO: Integrate with pronunciation & tajweed analysis
    return {
      score: 82,
      feedback: [
        { type: 'success', message: 'Great pronunciation of بِسْمِ' },
        { type: 'warning', message: 'Madd in الرَّحْمَٰنِ needs more length' },
        { type: 'error', message: 'Qalqalah on الرَّحِيمِ could be clearer' },
      ],
      nextSteps: [
        'Practice Madd rules for 5 minutes',
        'Review Qalqalah on the letter م',
        'Repeat this verse 3 more times',
      ],
    };
  }

  async answerQuestion(studentId: string, question: string): Promise<string> {
    // TODO: Integrate with LLM for Quran education Q&A
    const responses: Record<string, string> = {
      'madd': "Madd means to elongate a vowel sound. There are different types: Madd Tabee'i (2 counts), Madd Muttasil (4-5 counts), and Madd Munfasil (4-5 counts).",
      'qalqalah': 'Qalqalah is the echoing sound produced when stopping on certain letters (ق, ط, ب, ج, د). It creates a bouncing effect.',
      'default': "That's a great question! Let me explain that concept in detail.",
    };

    const key = Object.keys(responses).find(k => question.toLowerCase().includes(k));
    return responses[key || 'default'];
  }
}
