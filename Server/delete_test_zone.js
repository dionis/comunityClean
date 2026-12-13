const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Delete schedule first
  await prisma.schedule.deleteMany({ where: { zoneId: 8 } });
  // Then delete zone
  await prisma.zone.delete({ where: { id: 8 } });
  console.log('Zona 8 eliminada correctamente');
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());