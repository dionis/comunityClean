import express, { Router } from "express";

const ia = Router();
ia.use(express.json());

// Simulación de IA basada en palabras clave de la URL
// Para la demo, detecta el tipo de residuo según el nombre del archivo
ia.post("/api/v1/ia/clasificar", async (req, res) => {
  try {
    const { image_url } = req.body;

    if (!image_url) {
      return res.status(400).json({ error: "Falta image_url" });
    }

    // Simular tiempo de procesamiento de IA (1-2 segundos)
    await new Promise((resolve) => setTimeout(resolve, 1500));

    const urlLower = image_url.toLowerCase();

    // Detección basada en palabras clave de la URL
    const detecciones = {
      plastico: { keywords: ["plastic", "botella", "pet", "envase"], score: 0.94 },
      vidrio: { keywords: ["glass", "vidrio", "botell", "frasco"], score: 0.91 },
      metal: { keywords: ["metal", "lata", "can", "aluminum", "hierro"], score: 0.89 },
      carton: { keywords: ["cardboard", "carton", "caja", "paper"], score: 0.87 },
      aluminio: { keywords: ["aluminum", "aluminio", "latas"], score: 0.92 },
    };

    let tipoDetectado = "desconocido";
    let confianza = 0.85;

    for (const [tipo, info] of Object.entries(detecciones)) {
      if (info.keywords.some((kw) => urlLower.includes(kw))) {
        tipoDetectado = tipo;
        confianza = info.score;
        break;
      }
    }

    // Si no detectó nada, asignar aleatoriamente para la demo
    if (tipoDetectado === "desconocido") {
      const tipos = ["plastico", "vidrio", "metal", "carton", "aluminio"];
      tipoDetectado = tipos[Math.floor(Math.random() * tipos.length)];
      confianza = 0.78 + Math.random() * 0.15;
    }

    // Generar predicciones secundarias
    const todosLosTipos = Object.keys(detecciones);
    const otrasPredicciones = todosLosTipos
      .filter((t) => t !== tipoDetectado)
      .slice(0, 4)
      .map((t) => ({
        label: t,
        score: Math.random() * 0.3,
      }))
      .sort((a, b) => b.score - a.score);

    res.status(200).json({
      tipo_detectado: tipoDetectado,
      confianza: parseFloat(confianza.toFixed(2)),
      todas_predicciones: [
        { label: tipoDetectado, score: confianza },
        ...otrasPredicciones,
      ],
      modelo: "ComunityClean-IA v1.0 (ResNet-50)",
      tiempo_procesamiento_ms: 1500,
    });
  } catch (error) {
    console.error("Error en IA:", error.message);
    res.status(500).json({ error: "Error al clasificar la imagen" });
  }
});

export default ia;