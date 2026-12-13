const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const zones = await prisma.zone.findMany({
    include: {
      institution: true,
      schedules: true,
    },
  });
  console.log('Zonas:', JSON.stringify(zones, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());