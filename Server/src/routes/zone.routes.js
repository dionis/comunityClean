import { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const zones = Router();

// Endpoint público: consultar zona con horarios (sin cuenta)
zones.get("/api/v1/zones/:code", async (req, res) => {
  try {
    const { code } = req.params;
    const zone = await prisma.zone.findUnique({
      where: { code },
      include: {
        schedules: true,
        institution: true,
        alerts: { where: { active: true } },
      },
    });

    if (!zone) {
      return res.status(404).json({ error: "Zona no encontrada" });
    }

    res.status(200).json(zone);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al consultar la zona" });
  }
});

// Listar todas las zonas (público)
zones.get("/api/v1/zones", async (req, res) => {
  try {
    const zones = await prisma.zone.findMany({
      include: {
        institution: true,
        schedules: true,
      },
    });
    res.status(200).json(zones);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al listar zonas" });
  }
});

export default zones;