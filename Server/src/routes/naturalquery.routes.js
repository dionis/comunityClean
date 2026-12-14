import { Router } from "express";
import { prisma } from "../database";

const naturalQuery = Router();

// Helper function for default/general query case
async function handleGeneralQuery(query) {
  const zonesFound = await prisma.zone.findMany({
    where: {
      OR: [
        { name: { contains: query, mode: "insensitive" } },
        { code: { contains: query, mode: "insensitive" } },
        { description: { contains: query, mode: "insensitive" } },
      ],
      include: { institution: true, schedules: true },
    },
  });

  const mipymesFound = await prisma.mIPYME.findMany({
    where: {
      OR: [
        { nombre: { contains: query, mode: "insensitive" } },
        { tipo_negocio: { contains: query, mode: "insensitive" } },
        { direccion: { contains: query, mode: "insensitive" } },
      ],
      include: { acepta: true },
    },
  });

  return {
    tipo: "busqueda_general",
    query,
    resultados: {
      zonas: zonesFound.map(z => ({ nombre: z.name, codigo: z.code, descripcion: z.description })),
      mipymes: mipymesFound.map(m => ({ nombre: m.nombre, tipo: m.tipo_negocio, direccion: m.direccion }))
    },
    respuesta: "Encontré " + zonesFound.length + " zona(s) y " + mipymesFound.length + " MIPYME(s) relacionadas con \"" + query + "\"."
  };
}

// ============================================
// CONSULTA EN LENGUAJE NATURAL (PLN básico)
// ============================================

// POST /api/v1/consulta-natural - Procesar consulta en lenguaje natural
naturalQuery.post("/api/v1/consulta-natural", async (req, res) => {
  try {
    const { query } = req.body;

    if (!query || typeof query !== "string" || query.trim().length === 0) {
      return res.status(400).json({ error: "La consulta no puede estar vacía" });
    }

    const text = query.toLowerCase().trim();

    // Palabras clave para detectar intención
    const intents = {
      horario: ["cuándo", "cuando", "horario", "hora", "pasa", "pasa el camión", "recogida", "recoge"],
      zona: ["zona", "barrio", "sector", "área", "lugar"],
      reporte: ["reportar", "reportar", "acumulación", "basura", "basurero", "contenedor", "desbordado", "lleno", "problema"],
      prediccion: ["predicción", "prediccion", "próxima", "proxima", "cuándo pasará", "cuando pasará"],
      reciclaje: ["reciclaje", "reciclar", "ecoruta", "mipyme", "recicladora", "puntos"],
      alerta: ["alerta", "emergencia", "urgente", "sanitario", "peligro"],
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
              Lunes: "Lunes", Martes: "Martes", Miércoles: "Miércoles",
              Jueves: "Jueves", Viernes: "Viernes", Sábado: "Sábado", Domingo: "Domingo"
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
              respuesta: `El camión pasa por ${zone.name} los: ${zone.schedules.map(s => `${s.dayOfWeek} a las ${s.time}`).join(", ")}.`
            };
          } else {
            response = { tipo: "horario", respuesta: `La zona ${detectedZone.name} no tiene horarios configurados.` };
          }
        } else {
          // Listar todas las zonas con horarios
          const allZones = await prisma.zone.findMany({
            include: { schedules: true, institution: true },
          });
          response = {
            tipo: "horario_general",
            respuesta: "Aquí tienes los horarios de todas las zonas:",
            zonas: await Promise.all(
              (await prisma.zone.findMany({ include: { schedules: true, institution: true } })).map(async z => ({
                nombre: z.name,
                institucion: z.institution?.name,
                horarios: z.schedules.map(s => ({ dia: s.dayOfWeek, hora: s.time, estado: s.containerState }))
              }))
            )
          };
        }
        break;

      case "prediccion":
        if (detectedZone) {
          const zone = await prisma.zone.findUnique({
            where: { id: detectedZone.id },
            include: { schedules: { orderBy: { dayOfWeek: "asc" } } },
          });
          if (zone && zone.schedules.length > 0) {
            // Calcular próxima recogida (lógica simple)
            const now = new Date();
            const currentDay = now.getDay(); // 0 = Domingo
            const currentTime = now.getHours() * 60 + now.getMinutes();
            
            const dayOrder = { "Domingo": 0, "Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6 };
            const sorted = zone.schedules.sort((a, b) => {
              const dayA = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"].indexOf(a.dayOfWeek);
              const dayB = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"].indexOf(b.dayOfWeek);
              return dayOrder[a.dayOfWeek] - dayOrder[b.dayOfWeek];
            });
            
            let nextPickup = sorted[0];
            let minDaysDiff = 7;
            const nowDay = new Date().getDay();
            
            for (const s of zone.schedules) {
              const scheduleDay = ["Domingo","Lunes","Martes","Miércoles","Jueves","Viernes","Sábado"].indexOf(s.dayOfWeek);
              let diff = dayOrder[s.dayOfWeek] - new Date().getDay();
              if (diff < 0) diff += 7;
              if (diff === 0) {
                const [h, m] = s.time.split(":").map(Number);
                if (h * 60 + m < new Date().getHours() * 60 + new Date().getMinutes()) diff = 7;
              }
              if (diff < minDaysDiff) {
                minDaysDiff = diff;
                nextPickup = s;
              }
            }
            
            const nextDate = new Date();
            nextPickupDate.setDate(now.getDate() + minDaysDiff);
            
            return res.json({
              zona: { nombre: detectedZone.name },
              prediccion: {
                proxima_recogida: nextPickupDate.toISOString().split('T')[0],
                dia: nextPickup.dayOfWeek,
                hora: nextPickup.time,
                confianza: 0.85
              }
            });
          }
        }
        response = { tipo: "prediccion", respuesta: `La zona ${detectedZone.name} no tiene horarios para predecir.` };
        break;

      case "reporte":
        response = {
          tipo: "reporte",
          respuesta: "Para reportar acumulación de basura, ve a la página de Consulta Zonas y usa el botón 'Reportar acumulación'. Necesitarás una foto y la ubicación.",
          accion: "Ir a /consulta y hacer clic en 'Reportar acumulación'"
        };
        break;

      case "reciclaje":
        const mipymes = await prisma.mIPYME.findMany({
          include: { acepta: true, zona: true },
        });
        response = {
          tipo: "reciclaje",
          respuesta: "Aquí tienes las MIPYMES recicladoras disponibles:",
          mipymes: mipymes.map(m => ({
            nombre: m.nombre,
            tipo: m.tipo_negocio,
            direccion: m.direccion,
            horario: m.horario_atencion,
            acepta: m.acepta.map(a => ({ tipo: a.tipo_residuo, precio: a.precio_por_kg }))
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

      case "zona":
        if (detectedZone) {
          const zone = await prisma.zone.findUnique({
            where: { id: detectedZone.id },
            include: { schedules: true, institution: true, alerts: { where: { active: true } } },
          });
          response = {
            tipo: "zona",
            zona: {
              nombre: detectedZone.name,
              codigo: detectedZone.code,
              descripcion: detectedZone.description,
              institucion: detectedZone.institution?.name,
              horarios: zone.schedules,
              alertas: zone.alerts
            }
          };
        } else {
          const allZones = await prisma.zone.findMany({
            include: { institution: true, schedules: true },
          });
          response = {
            tipo: "lista_zonas",
            zonas: allZones.map(z => ({
              codigo: z.code,
              nombre: z.name,
              institucion: z.institution?.name,
              horarios: z.schedules.length
            }))
          };
        }
        break;

      default: {
        response = await handleGeneralQuery(query);
        break;
      }
    }

    res.json(response);
  } catch (error) {
    console.error("Error en consulta natural:", error);
    res.status(500).json({ error: "Error procesando la consulta" });
  }
});

export default naturalQuery;