import { Router } from "express";
import { prisma } from "../database";

const zones = Router();

// ============================================
// ENDPOINTS PÚBLICOS (consulta ciudadana)
// ============================================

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
    const zonesList = await prisma.zone.findMany({
      include: {
        institution: true,
        schedules: true,
      },
      orderBy: { name: "asc" },
    });
    res.status(200).json(zonesList);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Error al listar zonas" });
  }
});

// ============================================
// ENDPOINTS ADMIN (requieren autenticación admin)
// ============================================

// Crear zona
zones.post("/api/v1/zones", async (req, res) => {
  try {
    const { code, name, description, institutionId, latitude, longitude } = req.body;

    // Validaciones básicas
    if (!code || !name || !institutionId) {
      return res.status(400).json({ error: "code, name e institutionId son requeridos" });
    }

    // Verificar que la institución existe
    const institution = await prisma.institution.findUnique({
      where: { id: parseInt(institutionId) },
    });
    if (!institution) {
      return res.status(400).json({ error: "Institución no encontrada" });
    }

    const zone = await prisma.zone.create({
      data: {
        code: code.toUpperCase(),
        name,
        description: description || null,
        institutionId: parseInt(institutionId),
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
      },
      include: {
        institution: true,
        schedules: true,
      },
    });

    res.status(201).json(zone);
  } catch (error) {
    console.error("Error creando zona:", error);
    if (error.code === "P2002") {
      return res.status(400).json({ error: "El código de zona ya existe" });
    }
    res.status(500).json({ error: "No se pudo crear la zona" });
  }
});

// Actualizar zona
zones.put("/api/v1/zones/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { code, name, description, institutionId, latitude, longitude } = req.body;

    const zone = await prisma.zone.update({
      where: { id: parseInt(id) },
      data: {
        code: code?.toUpperCase(),
        name,
        description,
        institutionId: institutionId ? parseInt(institutionId) : undefined,
        latitude: latitude ? parseFloat(latitude) : undefined,
        longitude: longitude ? parseFloat(longitude) : undefined,
      },
      include: {
        institution: true,
        schedules: true,
      },
    });

    res.status(200).json(zone);
  } catch (error) {
    console.error("Error actualizando zona:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Zona no encontrada" });
    }
    if (error.code === "P2002") {
      return res.status(400).json({ error: "El código de zona ya existe" });
    }
    res.status(500).json({ error: "No se pudo actualizar la zona" });
  }
});

// Eliminar zona
zones.delete("/api/v1/zones/:id", async (req, res) => {
  try {
    const { id } = req.params;

    await prisma.zone.delete({
      where: { id: parseInt(id) },
    });

    res.status(200).json({ message: "Zona eliminada correctamente" });
  } catch (error) {
    console.error("Error eliminando zona:", error);
    if (error.code === "P2025") {
      return res.status(404).json({ error: "Zona no encontrada" });
    }
    res.status(500).json({ error: "No se pudo eliminar la zona" });
  }
});

// Crear horario para una zona
zones.post("/api/v1/zones/:id/schedules", async (req, res) => {
  try {
    const { id } = req.params;
    const { dayOfWeek, time, containerState } = req.body;

    if (!dayOfWeek || !time) {
      return res.status(400).json({ error: "dayOfWeek y time son requeridos" });
    }

    // Verificar que la zona existe
    const zone = await prisma.zone.findUnique({
      where: { id: parseInt(id) },
    });
    if (!zone) {
      return res.status(404).json({ error: "Zona no encontrada" });
    }

    const schedule = await prisma.schedule.create({
      data: {
        zoneId: parseInt(id),
        dayOfWeek,
        time,
        containerState: containerState || "NORMAL",
      },
    });

    res.status(201).json(schedule);
  } catch (error) {
    console.error("Error creando horario:", error);
    res.status(500).json({ error: "No se pudo crear el horario" });
  }
});

// ============================================
// INSTITUCIONES (para selects en formularios)
// ============================================

// Listar todas las instituciones (público)
zones.get("/api/v1/institutions", async (req, res) => {
  try {
    const institutions = await prisma.institution.findMany({
      orderBy: { name: "asc" },
      include: {
        zones: { select: { id: true, name: true } },
      },
    });
    res.status(200).json(institutions);
  } catch (error) {
    console.error("Error listando instituciones:", error);
    res.status(500).json({ error: "Error al listar instituciones" });
  }
});

export default zones;