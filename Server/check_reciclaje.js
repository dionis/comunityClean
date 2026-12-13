const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  const reportes = await prisma.reporteReciclaje.findMany({
    orderBy: { createdAt: 'desc' },
    include: { ciudadano: { select: { name: true, email: true } }, mipymeDestino: true },
  });
  console.log('Reportes:', JSON.stringify(reportes, null, 2));
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());