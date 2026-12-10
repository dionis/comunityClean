import express, { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const reports = Router();
reports.use(express.json());

// Ciudadano crea reporte (con o sin cuenta)
reports.post("/api/v1/reports", async (req, res) => {
  try {
    const { 
      userId = null, 
      zoneCode, 
      description, 
      image_url, 
      locations, 
      latitude, 
      longitude, 
      amountGarbage = 0 
    } = req.body;

    // Buscar la zona por código
    const zone = await prisma.zone.findUnique({ 
      where: { code: zoneCode } 
    });
    
    if (!zone) {
      return res.status(404).json({ error: "Zona no encontrada" });
    }

  // Crear el reporte
    const report = await prisma.request.create({
  data: {
    userId: null,
    zoneId: zone.id,
    locations: description + " | " + locations,
    image_url: image_url || null,
    latitude: latitude || null,
    longitude: longitude || null,
    amountGarbage: amountGarbage || 0,
    status: "PENDIENTE",
    priority: "MEDIA",
  },
});
    
    res.status(201).json(report);
  } catch (error) {
    console.error("Error creando reporte:", error);
    res.status(400).json({ error: "No se pudo crear el reporte" });
  }
});

// Listar reportes de una zona (público)
reports.get("/api/v1/reports/:zoneCode", async (req, res) => {
  try {
    const zone = await prisma.zone.findUnique({ 
      where: { code: req.params.zoneCode } 
    });
    
    if (!zone) {
      return res.status(404).json({ error: "Zona no encontrada" });
    }
    
    const list = await prisma.request.findMany({
      where: { zoneId: zone.id },
      orderBy: { createdAt: "desc" },
    });
    
    res.status(200).json(list);
  } catch (error) {
    console.error("Error listando reportes:", error);
    res.status(500).json({ error: "Error al listar reportes" });
  }
});

export default reports;