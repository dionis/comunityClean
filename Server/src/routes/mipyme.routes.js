import express, { Router } from "express";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const mipymes = Router();
mipymes.use(express.json());

// ============================================
// MIPYMES - CRUD
// ============================================

// Listar todas las MIPYMES (público)
mipymes.get("/api/v1/mipymes", async (req, res) => {
  try {
    const list = await prisma.mIPYME.findMany({
      include: {
        acepta: true,  // tipos de residuos que acepta
        zona: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json(list);
  } catch (error) {
    console.error("Error listando MIPYMES:", error);
    res.status(500).json({ error: "Error al listar MIPYMES" });
  }
});

// Detalle de una MIPYME por ID
mipymes.get("/api/v1/mipymes/:id", async (req, res) => {
  try {
    const mipyme = await prisma.mIPYME.findUnique({
      where: { id: parseInt(req.params.id) },
      include: {
        acepta: true,
        zona: true,
        reportes: {
          orderBy: { createdAt: "desc" },
        },
      },
    });
    if (!mipyme) {
      return res.status(404).json({ error: "MIPYME no encontrada" });
    }
    res.status(200).json(mipyme);
  } catch (error) {
    console.error("Error obteniendo MIPYME:", error);
    res.status(500).json({ error: "Error al obtener la MIPYME" });
  }
});

// ============================================
// REPORTES DE RECICLAJE
// ============================================

// Ciudadano crea reporte de reciclaje (con o sin cuenta)
mipymes.post("/api/v1/reciclaje", async (req, res) => {
  try {
    const {
      ciudadanoId = null,
      foto_url,
      ubicacion,
      latitude,
      longitude,
      residuos_detectados,
      mipymeDestinoId,
    } = req.body;

    // Calcular puntos según tipo de residuo
    let puntos = 0;
    if (residuos_detectados) {
      const tipos = residuos_detectados.toLowerCase().split(",");
      const precios = {
        plastico: 15, vidrio: 10, metal: 20, carton: 8, aluminio: 30,
      };
      puntos = tipos.reduce((sum, t) => sum + (precios[t.trim()] || 5), 0);
    }

    const reporte = await prisma.reporteReciclaje.create({
      data: {
        ciudadanoId,
        foto_url: foto_url || null,
        ubicacion: ubicacion || null,
        latitude: latitude || null,
        longitude: longitude || null,
        residuos_detectados: residuos_detectados || null,
        mipymeDestinoId: mipymeDestinoId || null,
        puntos_ganados: puntos,
        estado: "pendiente",
      },
    });

    // Si tiene ciudadano, actualizar sus puntos
    if (ciudadanoId) {
      await prisma.puntosCiudadano.upsert({
        where: { ciudadanoId },
        update: {
          puntos_acumulados: { increment: puntos },
        },
        create: {
          ciudadanoId,
          puntos_acumulados: puntos,
          nivel: "inicial",
        },
      });
    }

    res.status(201).json(reporte);
  } catch (error) {
    console.error("Error creando reporte de reciclaje:", error);
    res.status(400).json({ error: "No se pudo crear el reporte de reciclaje" });
  }
});

// Listar reportes de reciclaje (público o por ciudadano)
mipymes.get("/api/v1/reciclaje", async (req, res) => {
  try {
    const { ciudadanoId, mipymeId } = req.query;
    const where = {};
    if (ciudadanoId) where.ciudadanoId = parseInt(ciudadanoId);
    if (mipymeId) where.mipymeDestinoId = parseInt(mipymeId);

    const list = await prisma.reporteReciclaje.findMany({
      where,
      include: {
        ciudadano: { select: { name: true, last_name: true, email: true } },
        mipymeDestino: true,
      },
      orderBy: { createdAt: "desc" },
    });
    res.status(200).json(list);
  } catch (error) {
    console.error("Error listando reportes de reciclaje:", error);
    res.status(500).json({ error: "Error al listar reportes" });
  }
});

// Confirmar entrega de reciclaje (la MIPYME marca como entregado)
mipymes.put("/api/v1/reciclaje/:id/entregar", async (req, res) => {
  try {
    const reporte = await prisma.reporteReciclaje.update({
      where: { id: parseInt(req.params.id) },
      data: { estado: "entregado" },
    });
    res.status(200).json(reporte);
  } catch (error) {
    console.error("Error actualizando reporte:", error);
    res.status(400).json({ error: "No se pudo actualizar el reporte" });
  }
});

// ============================================
// PUNTOS DEL CIUDADANO
// ============================================

// Ver puntos de un ciudadano
mipymes.get("/api/v1/puntos/:ciudadanoId", async (req, res) => {
  try {
    const puntos = await prisma.puntosCiudadano.findUnique({
      where: { ciudadanoId: parseInt(req.params.ciudadanoId) },
      include: { ciudadano: { select: { name: true, email: true } } },
    });
    if (!puntos) {
      return res.status(404).json({ error: "Ciudadano sin puntos registrados" });
    }
    res.status(200).json(puntos);
  } catch (error) {
    console.error("Error obteniendo puntos:", error);
    res.status(500).json({ error: "Error al obtener puntos" });
  }
});

export default mipymes;