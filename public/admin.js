const form = document.getElementById("tokenForm");
const tokenInput = document.getElementById("adminToken");
const statusEl = document.getElementById("status");
const summary = document.getElementById("summary");
const rows = document.getElementById("recentRows");

function setStatus(message) {
  statusEl.textContent = message;
}

function renderSummary(totals) {
  summary.innerHTML = "";
  for (const item of totals) {
    const card = document.createElement("article");
    card.className = "summary-card";
    card.innerHTML = `<span>${item.decision}</span><strong>${item.total}</strong><small>avg risk ${item.avg_risk}</small>`;
    summary.append(card);
  }
}

function renderRows(recent) {
  rows.innerHTML = "";
  for (const visit of recent) {
    const tr = document.createElement("tr");
    const reasons = JSON.parse(visit.reasons || "[]").join(", ");
    tr.innerHTML = `
      <td>${visit.created_at}</td>
      <td>${visit.country || "-"}</td>
      <td>${visit.path}</td>
      <td><span class="badge ${visit.decision}">${visit.decision}</span></td>
      <td>${visit.risk_score}</td>
      <td>${reasons || "-"}</td>
    `;
    rows.append(tr);
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  setStatus("Loading...");
  const response = await fetch("/api/stats", {
    headers: { authorization: `Bearer ${tokenInput.value}` }
  });
  if (!response.ok) {
    setStatus("Unauthorized or unavailable.");
    return;
  }
  const data = await response.json();
  renderSummary(data.totals || []);
  renderRows(data.recent || []);
  setStatus(`Loaded ${data.recent?.length || 0} recent visits.`);
});
