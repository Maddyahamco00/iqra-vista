const { PrismaClient } = require('@prisma/client');

async function testConnection(url) {
  const prisma = new PrismaClient({
    datasources: { db: { url } }
  });

  try {
    const users = await prisma.user.findMany({
      select: { id: true, email: true, name: true, role: true, createdAt: true }
    });
    console.log('SUCCESS! Found', users.length, 'users:');
    console.log(users);
  } catch (error) {
    console.error('FAILED:', error.message);
  } finally {
    await prisma.$disconnect();
  }
}

async function run() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Set DATABASE_URL before running this script.');
  }

  for (const port of [5432, 5433]) {
    const url = new URL(process.env.DATABASE_URL);
    url.port = String(port);
    console.log(`--- Testing ${port} ---`);
    await testConnection(url.toString());
  }
}

run().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
