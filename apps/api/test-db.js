const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, createdAt: true }
    });
    console.log('CONNECTED_OK');
    console.log('User count:', users.length);
    console.log('Users:', JSON.stringify(users, null, 2));
  } catch (err) {
    console.error('DB_ERROR:', err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
