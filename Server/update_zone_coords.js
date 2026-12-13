const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Coordenadas aproximadas para zonas de Santiago de Cuba
  const updates = [
    { id: 7, latitude: 20.0247, longitude: -75.8219 }, // Centro Santiago
  ];
  
  for (const z of updates) {
    const updated = await prisma.zone.update({
      where: { id: z.id },
      data: { latitude: z.latitude, longitude: z.longitude },
    });
    console.log(`Zona ${updated.id} (${updated.name}) actualizada:`, updated.latitude, updated.longitude);
  }
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());