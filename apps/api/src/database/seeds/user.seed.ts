import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

export async function seedTestUsers(prisma: PrismaClient) {
  console.log('👤 Seeding test users...');

  const password = await bcrypt.hash('TestPass123', 12);

  // 1. Test Admin (Maddyahamco / School Owner)
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@iqravista.com' },
    update: {},
    create: {
      email: 'admin@iqravista.com',
      password,
      name: 'Maddyahamco Admin',
      role: UserRole.ADMIN,
    },
  });

  await prisma.admin.upsert({
    where: { userId: adminUser.id },
    update: {},
    create: {
      userId: adminUser.id,
      permissions: ['ALL'],
    },
  });

  console.log('✅ Admin user: admin@iqravista.com / TestPass123');

  // 2. Test Parent
  const parentUser = await prisma.user.upsert({
    where: { email: 'parent@test.com' },
    update: {},
    create: {
      email: 'parent@test.com',
      password,
      name: 'Test Parent',
      role: UserRole.PARENT,
    },
  });

  const parent = await prisma.parent.upsert({
    where: { userId: parentUser.id },
    update: {},
    create: {
      userId: parentUser.id,
    },
  });

  console.log('✅ Parent user: parent@test.com / TestPass123');

  // 3. Test Student (linked to parent)
  const studentUser = await prisma.user.upsert({
    where: { email: 'student@test.com' },
    update: {},
    create: {
      email: 'student@test.com',
      password,
      name: 'Ahmed Test',
      role: UserRole.STUDENT,
    },
  });

  await prisma.student.upsert({
    where: { userId: studentUser.id },
    update: {},
    create: {
      userId: studentUser.id,
      age: 10,
      currentLevel: 'BEGINNER',
      learningGoal: 'Complete Surah Al-Fatihah with proper Tajweed',
      preferredTime: 'Evening',
      parentId: parent.id,
    },
  });
  const student = await prisma.student.findUniqueOrThrow({ where: { userId: studentUser.id } });

  console.log('✅ Student user: student@test.com / TestPass123');

  await seedStudentHistory(prisma, student.id);

  console.log('✅ Test users seeded successfully');
}

/**
 * Seed learning history for the test student so the dashboard and /me
 * endpoints return real (non-zero) data. Idempotent: only fills tables
 * that are still empty for this student.
 */
async function seedStudentHistory(prisma: PrismaClient, studentId: string) {
  if ((await prisma.progress.count({ where: { studentId } })) === 0) {
    const categories = ['READING', 'TAJWEED', 'MEMORIZATION', 'FLUENCY', 'OVERALL'] as const;
    await prisma.progress.createMany({
      data: Array.from({ length: 7 }, (_, d) => ({
        studentId,
        category: categories[d % categories.length],
        score: 92 - d * 3,
        details: { source: 'seed', dayOffset: d },
        createdAt: new Date(Date.now() - d * 86400000),
      })),
    });
  }

  if ((await prisma.assessment.count({ where: { studentId } })) === 0) {
    await prisma.assessment.createMany({
      data: [
        { studentId, type: 'INITIAL', levelAssigned: 'BEGINNER', score: 72, createdAt: new Date(Date.now() - 21 * 86400000) },
        { studentId, type: 'TAJWEED', score: 81, createdAt: new Date(Date.now() - 14 * 86400000) },
        { studentId, type: 'PERIODIC', score: 88, createdAt: new Date(Date.now() - 3 * 86400000) },
      ],
    });
  }

  for (let i = 0; i < 5; i++) {
    const lessonId = `lesson-beginner-${i + 1}`;
    await prisma.lessonCompletion.upsert({
      where: { studentId_lessonId: { studentId, lessonId } },
      update: {},
      create: { studentId, lessonId, score: 80 + i, completedAt: new Date(Date.now() - (5 - i) * 86400000) },
    });
  }

  console.log('✅ Seeded student learning history (progress, assessments, lesson completions)');
}
