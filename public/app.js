const root = document.getElementById("app");

root.innerHTML = `
  <h1>Detector de anomalías policiales</h1>

  <div class="card">
    <form id="form">
      <textarea id="report_text" placeholder="Texto del reporte" required></textarea>

      <select id="report_type" required>
        <option value="">Tipo de reporte</option>
        <option value="robo">Robo</option>
        <option value="agresión">Agresión</option>
        <option value="incidente vial">Incidente vial</option>
      </select>

      <input id="location_scope" placeholder="Localización" />
      <input id="incident_datetime" type="datetime-local" />

      <button type="submit">Analizar</button>
    </form>
  </div>

  <div class="card" id="result" style="display:none;"></div>

  <button id="toggle" style="display:none;">Ver JSON</button>
  <pre id="raw" style="display:none;"></pre>
`;

const form = document.getElementById("form");
const result = document.getElementById("result");
const raw = document.getElementById("raw");
const toggle = document.getElementById("toggle");

form.onsubmit = async (e) => {
  e.preventDefault();

  const payload = {
    report_text: report_text.value,
    report_type: report_type.value,
    location_scope: location_scope.value,
    incident_datetime: incident_datetime.value
  };

  const res = await fetch("/api/police-anomalies", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });

  const data = await res.json();

  result.style.display = "block";
  result.innerHTML = `
    <h2>${data.is_anomalous ? "🚨 ANOMALÍA" : "✅ OK"}</h2>
    <p>Confianza: ${(data.confidence * 100).toFixed(0)}%</p>
  `;

  data.anomalies.forEach(a => {
    result.innerHTML += `
      <div class="card ${a.severity}">
        <strong>${a.type}</strong>
        <p>${a.evidence}</p>
        <em>${a.recommended_action}</em>
      </div>
    `;
  });

  raw.textContent = JSON.stringify(data, null, 2);
  toggle.style.display = "block";
};

toggle.onclick = () => {
  raw.style.display = raw.style.display === "none" ? "block" : "none";
};
