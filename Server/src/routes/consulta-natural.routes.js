import { Router } from "express";
import { prisma } from "../database";

const consultaNatural = Router();

// POST /api/v1/consulta-natural - Procesar consulta en lenguaje natural
consultaNatural.post("/api/v1/consulta-natural", async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return res.status(400).json({ error: "La consulta no puede estar vacía" });
    }

    const text = query.toLowerCase().trim();

    // Palabras clave para detectar intención
    const intents = {
      horario: ["cuándo", "cuando", "horario", "hora", "pasa", "pasar", "camión", "camion", "recogida", "recoge", "recoge basura"],
      reportar: ["reportar", "reportado", "reportado", "desbordado", "basura", "basurero", "contenedor", "lleno", "problema", "sucio"],
      reciclaje: ["reciclaje", "reciclar", "ecoruta", "mipyme", "recicladora", "puntos", "valorizable"],
      alerta: ["alerta", "emergencia", "urgente", "sanitario", "peligro", "dengue", "mosquito"],
      ayuda: ["ayuda", "ayuda", "ayuda", "qué puedo", "que puedo", "opciones", "menú", "menu"],
    };

    // Detectar intención principal
    let detectedIntent = "general";
    let maxMatches = 0;

    for (const [intent, keywords] of Object.entries(intents)) {
      const matches = keywords.filter(k => text.includes(k)).length;
      if (matches > maxMatches) {
        maxMatches = matches;
        detectedIntent = intent;
      }
    }

    // Extraer posible nombre de zona
    const zones = await prisma.zone.findMany({
      select: { id: true, code: true, name: true },
    });

    let detectedZone = null;
    for (const zone of zones) {
      if (text.includes(zone.name.toLowerCase()) || text.includes(zone.code.toLowerCase())) {
        detectedZone = zone;
        break;
      }
    }

    // Procesar según intención detectada
    let response = {};

    switch (detectedIntent) {
      case "horario":
        if (detectedZone) {
          const zone = await prisma.zone.findUnique({
            where: { id: detectedZone.id },
            include: { schedules: { orderBy: { dayOfWeek: "asc" } }, institution: true },
          });
          if (zone && zone.schedules.length > 0) {
            const dayNames = {
              lunes: "lunes", martes: "martes", miércoles: "miércoles",
              jueves: "jueves", viernes: "viernes", sábado: "sábado", domingo: "domingo"
            };
            const horarios = zone.schedules.map(s => 
              `${s.dayOfWeek} a las ${s.time} (${s.containerState || "NORMAL"})`
            ).join(", ");
            response = {
              tipo: "horario",
              zona: zone.name,
              institucion: zone.institution?.name,
              horarios: zone.schedules.map(s => ({
                dia: s.dayOfWeek,
                hora: s.time,
                estado: s.containerState
              })),
              respuesta: `El camión pasa por ${zone.name} los ${zone.schedules.map(s => s.dayOfWeek).join(", ")} a las ${zone.schedules.map(s => s.time).join(", ")}.`
            };
          } else {
            response = { tipo: "horario", respuesta: `La zona ${detectedZone.name} no tiene horarios registrados.` };
          }
        } else {
          const allZones = await prisma.zone.findMany({
            include: { schedules: true, institution: true },
          });
          response = {
            tipo: "horario_general",
            respuesta: "Aquí tienes los horarios de todas las zonas:",
            zonas: allZones.map(z => ({
              nombre: z.name,
              institution: z.institution?.name,
              horarios: z.schedules.map(s => `${s.dayOfWeek} ${s.time}`).join(", ")
            }))
          };
        }
        break;

      case "reportar":
        response = {
          tipo: "reporte",
          respuesta: "Para reportar acumulación de basura, ve a la página de Consulta Zonas y usa el botón 'Reportar acumulación con foto y ubicación'.",
          accion: "Ir a /consulta y hacer clic en 'Reportar acumulación'"
        };
        break;

      case "reciclaje":
        const mipymes = await prisma.mIPYME.findMany({
          include: { acepta: true },
          take: 5,
        });
        response = {
          tipo: "reciclaje",
          respuesta: "Aquí tienes las MIPYMES recicladoras disponibles:",
          mipymes: mipymes.map(m => ({
            nombre: m.nombre,
            tipo: m.tipo_negocio,
            direccion: m.direccion,
            acepta: m.acepta.map(r => r.tipo_residuo)
          }))
        };
        break;

      case "alerta":
        const alerts = await prisma.alert.findMany({
          where: { active: true },
          include: { zone: true },
          orderBy: { createdAt: "desc" },
          take: 5,
        });
        response = {
          tipo: "alerta",
          alertas: alerts.map(a => ({
            mensaje: a.message,
            tipo: a.type,
            zona: a.zone?.name,
            fecha: a.createdAt
          }))
        };
        break;

      default:
        const zonesFound = await prisma.zone.findMany({
          where: {
            OR: [
              { name: { contains: query, mode: "insensitive" } },
              { code: { contains: query, mode: "insensitive" } },
            ],
            include: { schedules: true },
          },
          take: 5,
        });

        const mipymesFound = await prisma.mIPYME.findMany({
          where: {
            OR: [
              { nombre: { contains: query, mode: "insensitive" } },
              { tipo_negocio: { contains: query, mode: "insensitive" } },
              { direccion: { contains: query, mode: "insensitive" } },
            ],
            take: 5,
          },
        });

        response = {
          tipo: "busqueda_general",
          query: query,
          zonas_encontradas: zonesFound.map(z => ({
            nombre: z.name,
            codigo: z.code,
            horarios: z.schedules.length
          })),
          mipymes_encontradas: mipymesFound.map(m => ({
            nombre: m.nombre,
            tipo: m.tipo_negocio,
            direccion: m.direccion
          })),
          respuesta: `Encontré ${zonesFound.length} zona(s) y ${mipymesFound.length} MIPYME(s) relacionadas con "${query}".`
        };
    }

    res.json(response);
  } catch (error) {
    console.error("Error en consulta en lenguaje natural:", error);
    res.status(500).json({ error: "Error procesando la consulta" });
  }
});

export default consultaNatural;