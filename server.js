import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import Ajv from "ajv";
import { fileURLToPath } from "url";

const app = express();
app.use(express.json({ limit: "1mb" }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Servir frontend
app.use(express.static(path.join(__dirname, "public")));

// Config
const PORT = process.env.PORT || 3000;
const CEREBRAS_BASE_URL = process.env.CEREBRAS_BASE_URL || "https://api.cerebras.ai/v1";
const CEREBRAS_MODEL = process.env.CEREBRAS_MODEL || "llama-3.3-70b";
const CEREBRAS_API_KEY = process.env.CEREBRAS_API_KEY;

// Prompt (archivo EXISTENTE)
const prompt = fs.readFileSync(path.join(__dirname, "prompt.md"), "utf-8");

// JSON Schema INLINE (no archivo nuevo)
const schema = {
  type: "object",
  required: ["is_anomalous", "confidence", "notes", "anomalies"],
  properties: {
    is_anomalous: { type: "boolean" },
    confidence: { type: "number", minimum: 0, maximum: 1 },
    notes: { type: "string" },
    anomalies: {
      type: "array",
      maxItems: 5,
      items: {
        type: "object",
        required: ["type", "severity", "evidence", "recommended_action"],
        properties: {
          type: { type: "string" },
          severity: { type: "string", enum: ["baja", "media", "alta"] },
          evidence: { type: "string" },
          recommended_action: { type: "string" }
        }
      }
    }
  }
};

const ajv = new Ajv({ allErrors: true });
const validate = ajv.compile(schema);

// Health
app.get("/api/health", (req, res) => {
  res.json({ ok: true });
});

// Caso de uso
app.post("/api/police-anomalies", async (req, res) => {
  try {
    if (!CEREBRAS_API_KEY) {
      return res.status(500).json({ error: "Missing CEREBRAS_API_KEY" });
    }

    const { report_text, report_type, location_scope, incident_datetime } = req.body;

    if (!report_text || !report_type) {
      return res.status(400).json({
        error: "report_text y report_type son obligatorios"
      });
    }

    const userPrompt = `
${prompt}

INPUT:
${JSON.stringify(
  { report_text, report_type, location_scope, incident_datetime },
  null,
  2
)}
`.trim();

    const payload = {
      model: CEREBRAS_MODEL,
      messages: [
        { role: "system", content: "Devuelve SOLO JSON válido conforme al schema." },
        { role: "user", content: userPrompt }
      ],
      temperature: 0.2,
      response_format: { type: "json_object" }
    };

    const r = await fetch(`${CEREBRAS_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${CEREBRAS_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(payload)
    });

    const data = await r.json();
    if (!r.ok) return res.status(r.status).json(data);

    const parsed = JSON.parse(data.choices[0].message.content);

    if (!validate(parsed)) {
      return res.status(500).json({
        error: "Salida no válida según schema",
        details: validate.errors
      });
    }

    res.json(parsed);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Running on http://localhost:${PORT}`);
});
