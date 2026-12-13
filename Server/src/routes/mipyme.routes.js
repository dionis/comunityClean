import express, { Router } from "express";
import { prisma } from "../database";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configurar multer para subida de fotos
const uploadDir = path.join(__dirname, "..", "..", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith("image/")) cb(null, true);
    else cb(new Error("Solo se permiten imágenes"), false);
  },
});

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
        acepta: true,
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
        reportes: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!mipyme) return res.status(404).json({ error: "MIPYME no encontrada" });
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
// Acepta multipart/form-data con campo 'foto' (archivo) + campos de texto
mipymes.post("/api/v1/reciclaje", upload.single("foto"), async (req, res) => {
  try {
    // req.file = archivo subido (si hay)
    // req.body = campos de texto
    const {
      ciudadanoId = null,
      ubicacion,
      latitude,
      longitude,
      residuos_detectados,
      mipymeDestinoId,
      foto_url: bodyFotoUrl, // URL opcional si no sube archivo
    } = req.body;

    // Determinar foto_url: archivo subido > URL en body > null
    let foto_url = null;
    if (req.file) {
      foto_url = `/uploads/${req.file.filename}`;
    } else if (bodyFotoUrl) {
      foto_url = bodyFotoUrl;
    }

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
        ciudadanoId: ciudadanoId ? parseInt(ciudadanoId) : null,
        foto_url,
        ubicacion: ubicacion || null,
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        residuos_detectados: residuos_detectados || null,
        mipymeDestinoId: mipymeDestinoId ? parseInt(mipymeDestinoId) : null,
        puntos_ganados: puntos,
        estado: "pendiente",
      },
    });

    // Si tiene ciudadano, actualizar sus puntos
    if (ciudadanoId) {
      await prisma.puntosCiudadano.upsert({
        where: { ciudadanoId: parseInt(ciudadanoId) },
        update: { puntos_acumulados: { increment: puntos } },
        create: { ciudadanoId: parseInt(ciudadanoId), puntos_acumulados: puntos, nivel: "inicial" },
      });
    }

    res.status(201).json(reporte);
  } catch (error) {
    console.error("Error creando reporte de reciclaje:", error);
    // Limpiar archivo subido si hubo error
    if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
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