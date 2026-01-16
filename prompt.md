Devuelve SOLO JSON válido (sin markdown, sin texto extra).
Idioma: español.

NO inventes datos.
Si falta información, indícalo en "notes" y reduce la confianza.

OBJETIVO:
Analizar un reporte policial y detectar posibles anomalías
(incoherencias temporales, lógicas, geográficas o procedimentales).

REGLAS:
- Máximo 5 anomalías.
- Si no hay anomalías claras, is_anomalous debe ser false.
- Ordena las anomalías por severidad (alta → baja).

FORMATO DE SALIDA (OBLIGATORIO):
{
  "is_anomalous": boolean,
  "confidence": number (0–1),
  "notes": string,
  "anomalies": [
    {
      "type": string,
      "severity": "baja" | "media" | "alta",
      "evidence": string,
      "recommended_action": string
    }
  ]
}
