import { Router } from "express";
import { prisma } from "../database";

const predictions = Router();

// ============================================
// PREDICCIÓN DE RECOGIDA (Series Temporales)
// ============================================

// POST /api/v1/prediccion - Predecir próxima recogida para una zona
predictions.post("/api/v1/prediccion", async (req, res) => {
  try {
    const { zoneId, code } = req.body;

    if (!zoneId && !code) {
      return res.status(400).json({ error: "zoneId o code son requeridos" });
    }

    // Buscar la zona
    const where = zoneId ? { id: parseInt(zoneId) } : { code: code.toUpperCase() };
    const zone = await prisma.zone.findUnique({
      where,
      include: {
        schedules: {
          orderBy: { dayOfWeek: "asc" },
        },
        institution: true,
      },
    });

    if (!zone) {
      return res.status(404).json({ error: "Zona no encontrada" });
    }

    if (!zone.schedules || zone.schedules.length === 0) {
      return res.status(400).json({ 
        error: "La zona no tiene horarios configurados",
        zone: { id: zone.id, name: zone.name }
      });
    }

    // Calcular predicción
    const prediction = calculateNextPickup(zone.schedules);

    res.status(200).json({
      zona: {
        id: zone.id,
        code: zone.code,
        name: zone.name,
        institution: zone.institution?.name || "Servicios Comunales",
      },
      prediccion: {
        proxima_recogida: prediction.date,
        dia_semana: prediction.dayName,
        hora: prediction.time,
        confianza: prediction.confidence,
        frecuencia: prediction.frequency,
        mensaje: `Próxima recogida estimada: ${prediction.dayName} ${prediction.date} a las ${prediction.time} (confianza: ${Math.round(prediction.confidence * 100)}%)`
      }
    });
  } catch (error) {
    console.error("Error en predicción:", error);
    res.status(500).json({ error: "Error al calcular predicción" });
  }
});

// GET /api/v1/prediccion/:zoneId - Obtener predicción para una zona (versión GET)
predictions.get("/api/v1/prediccion/:zoneId", async (req, res) => {
  try {
    const { zoneId } = req.params;
    
    const zone = await prisma.zone.findUnique({
      where: { id: parseInt(zoneId) },
      include: {
        schedules: { orderBy: { dayOfWeek: "asc" } },
        institution: true,
      },
    });

    if (!zone) {
      return res.status(404).json({ error: "Zona no encontrada" });
    }

    if (!zone.schedules || zone.schedules.length === 0) {
      return res.status(400).json({ 
        error: "La zona no tiene horarios configurados",
        zone: { id: zone.id, name: zone.name }
      });
    }

    const prediction = calculateNextPickup(zone.schedules);

    res.status(200).json({
      zona: {
        id: zone.id,
        code: zone.code,
        name: zone.name,
        institution: zone.institution?.name || "Servicios Comunales",
      },
      prediccion: {
        proxima_recogida: prediction.date,
        dia_semana: prediction.dayName,
        hora: prediction.time,
        confianza: prediction.confidence,
        frecuencia: prediction.frequency,
        mensaje: `Próxima recogida estimada: ${prediction.dayName} ${prediction.date} a las ${prediction.time} (confianza: ${Math.round(prediction.confidence * 100)}%)`
      }
    });
  } catch (error) {
    console.error("Error en predicción:", error);
    res.status(500).json({ error: "Error al calcular predicción" });
  }
});

// ============================================
// FUNCIONES AUXILIARES
// ============================================

/**
 * Calcula la próxima recogida basada en los horarios configurados
 * Analiza la frecuencia de días de la semana
 */
function calculateNextPickup(schedules) {
  const dayNames = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];
  const dayOrder = { "Domingo": 0, "Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6 };
  
  const now = new Date();
  const currentDay = now.getDay(); // 0 = Domingo, 1 = Lunes, etc.
  const currentTime = now.getHours() * 60 + now.getMinutes(); // minutos desde medianoche

  // Ordenar horarios por día de la semana
  const sortedSchedules = [...schedules].sort((a, b) => dayOrder[a.dayOfWeek] - dayOrder[b.dayOfWeek]);

  // Buscar la próxima recogida
  let nextPickup = null;
  let minDaysDiff = 7; // máximo 7 días

  for (const schedule of sortedSchedules) {
    const scheduleDay = dayOrder[schedule.dayOfWeek];
    let daysDiff = scheduleDay - currentDay;

    // Si es el mismo día, verificar si ya pasó la hora
    if (daysDiff === 0) {
      const [hours, minutes] = schedule.time.split(":").map(Number);
      const scheduleMinutes = hours * 60 + minutes;
      
      if (scheduleMinutes > currentTime) {
        daysDiff = 0;
      } else {
        daysDiff = 7; // ya pasó, buscar la próxima semana
      }
    } else if (daysDiff < 0) {
      daysDiff += 7; // día pasado, buscar la próxima semana
    }

    if (daysDiff < minDaysDiff) {
      minDaysDiff = daysDiff;
      nextPickup = schedule;
    }
  }

  // Si no encontró ninguno (edge case), usar el primero
  if (!nextPickup) {
    nextPickup = sortedSchedules[0];
    minDaysDiff = (7 - currentDay + dayOrder[nextPickup.dayOfWeek]) % 7;
  }

  // Calcular fecha de la próxima recogida
  const nextDate = new Date(now);
  nextDate.setDate(now.getDate() + minDaysDiff);
  nextDate.setHours(0, 0, 0, 0);

  // Calcular confianza basada en regularidad
  const frequency = calculateFrequency(schedules);
  const confidence = calculateConfidence(schedules);

  const [hours, minutes] = nextPickup.time.split(":").map(Number);
  const timeFormatted = `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;

  return {
    date: nextDate.toISOString().split('T')[0], // YYYY-MM-DD
    dayName: nextPickup.dayOfWeek,
    time: timeFormatted,
    confidence,
    frequency,
  };
}

/**
 * Calcula la frecuencia de recogida (días entre recogidas)
 */
function calculateFrequency(schedules) {
  if (schedules.length <= 1) return "Semanal";
  
  const dayOrder = { "Domingo": 0, "Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6 };
  const sorted = [...schedules].sort((a, b) => dayOrder[a.dayOfWeek] - dayOrder[b.dayOfWeek]);
  
  let totalDiff = 0;
  for (let i = 1; i < sorted.length; i++) {
    let diff = dayOrder[sorted[i].dayOfWeek] - dayOrder[sorted[i-1].dayOfWeek];
    if (diff < 0) diff += 7;
    totalDiff += diff;
  }
  
  const avgDiff = totalDiff / (sorted.length - 1);
  return `${Math.round(avgDiff)} días`;
}

/**
 * Calcula la confianza de la predicción (0-1)
 * Basada en la regularidad de los horarios
 */
function calculateConfidence(schedules) {
  if (schedules.length === 0) return 0;
  
  // Factores de confianza
  let confidence = 0.5; // base
  
  // Más horarios = más confianza
  if (schedules.length >= 3) confidence += 0.2;
  else if (schedules.length >= 2) confidence += 0.1;
  
  // Regularidad en días (diferencia constante)
  const dayOrder = { "Domingo": 0, "Lunes": 1, "Martes": 2, "Miércoles": 3, "Jueves": 4, "Viernes": 5, "Sábado": 6 };
  const sorted = [...schedules].sort((a, b) => dayOrder[a.dayOfWeek] - dayOrder[b.dayOfWeek]);
  
  if (sorted.length >= 2) {
    const diffs = [];
    for (let i = 1; i < sorted.length; i++) {
      let diff = dayOrder[sorted[i].dayOfWeek] - dayOrder[sorted[i-1].dayOfWeek];
      if (diff < 0) diff += 7;
      diffs.push(diff);
    }
    
    // Verificar regularidad
    const avgDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;
    const variance = diffs.reduce((sum, d) => sum + Math.pow(d - avgDiff, 2), 0) / diffs.length;
    
    if (variance < 1) confidence += 0.2; // Muy regular
    else if (variance < 3) confidence += 0.1; // Algo regular
  }
  
  // Consistencia en horarios
  const times = schedules.map(s => {
    const [h, m] = s.time.split(":").map(Number);
    return h * 60 + m;
  });
  const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
  const timeVariance = times.reduce((sum, t) => sum + Math.pow(t - avgTime, 2), 0) / times.length;
  
  if (timeVariance < 30) confidence += 0.1; // Horarios consistentes
  
  return Math.min(confidence, 0.95); // máximo 95%
}

export default predictions;