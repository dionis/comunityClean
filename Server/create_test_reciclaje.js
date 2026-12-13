const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function main() {
  // Crear reporte reciclaje con ciudadanoId=2
  const reporte = await prisma.reporteReciclaje.create({
    data: {
      ciudadanoId: 2,
      foto_url: null,
      ubicacion: "Calle Test 123, Santiago",
      latitude: 20.02,
      longitude: -75.82,
      residuos_detectados: "plastico,carton",
      mipymeDestinoId: null,
      estado: "pendiente",
      puntos_ganados: 23,
    },
  });
  console.log('Reporte reciclaje creado:', reporte);
}

main()
  .catch(e => console.error(e))
  .finally(async () => await prisma.$disconnect());