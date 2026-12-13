const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const requests = await prisma.request.findMany({
    include: {
      user: true,
      zone: { include: { institution: true } },
    },
  });
  console.log('Requests:', JSON.stringify(requests, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());