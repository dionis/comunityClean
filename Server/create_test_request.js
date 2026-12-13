const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Crear request con userId=2 (Miguel)
  const request = await prisma.request.create({
    data: {
      userId: 2,
      amountGarbage: 10,
      stat: false,
      image_url: null,
      locations: "Contenedor desbordado en prueba de usuario logueado",
      zoneId: 7,
      status: "PENDIENTE",
      priority: "ALTA",
    },
  });
  console.log('Request creado:', request);
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());