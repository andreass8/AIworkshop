
import "dotenv/config";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const BASE_URL = process.env.CEREBRAS_BASE_URL || "https://api.cerebras.ai/v1";
const API_KEY = process.env.CEREBRAS_API_KEY;
const MODEL = process.env.CEREBRAS_MODEL || "llama-3.3-70b";

if (!API_KEY) {
  throw new Error("Missing CEREBRAS_API_KEY in .env");
}

// Cargar prompt desde fichero (como exige el enunciado)
const promptTemplate = fs.readFileSync(
  path.join(__dirname, "prompts/police_anomalies.prompt.md"),
  "utf-8"
);

// ----------- Ejemplo de input estructurado -----------
const input = {
  report_text:
    "El informe indica que el sospechoso fue detenido antes de que la patrulla llegara al lugar.",
  report_type: "robo",
  location_scope: "Oviedo",
  incident_datetime: "2025-01-10T22:15"
};

// ----------- Llamada a Cerebras -----------
async function analyzePoliceReport() {
  const userPrompt = `
${promptTemplate}

INPUT:
${JSON.stringify(input, null, 2)}
`.trim();

  const payload = {
    model: MODEL,
    messages: [
      {
        role: "system",
        content:
          "Devuelve SOLO JSON válido conforme al schema. Sin markdown ni texto adicional."
      },
      { role: "user", content: userPrompt }
    ],
    temperature: 0.2,
    max_tokens: 500,
    stream: false,
    response_format: { type: "json_object" }
  };

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${API_KEY}`
    },
    body: JSON.stringify(payload)
  });

  if (!res.ok) {
    throw new Error(
      `Error en Cerebras: ${res.status} ${res.statusText}\n${await res.text()}`
    );
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content;
}

// ----------- Ejecución -----------
(async () => {
  console.log("== Análisis de reporte policial ==");

  const result = await analyzePoliceReport();
  console.log(result);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
