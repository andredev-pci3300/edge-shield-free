const form = document.getElementById("tokenForm");
const tokenInput = document.getElementById("adminToken");
const statusEl = document.getElementById("status");
const summary = document.getElementById("summary");
const rows = document.getElementById("recentRows");

function setStatus(message) {
  statusEl.textContent = message;
}

/**
 * Cria um elemento com textContent seguro contra XSS.
 * Substitui o uso de innerHTML com interpolação de strings do servidor.
 */
function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function renderSummary(totals) {
  summary.innerHTML = "";
  for (const item of totals) {
    const card = document.createElement("article");
    card.className = "summary-card";
    card.append(
      el("span", item.decision),
      el("strong", item.total),
      el("small", `avg risk ${item.avg_risk}`)
    );
    summary.append(card);
  }
}

function renderRows(recent) {
  rows.innerHTML = "";
  for (const visit of recent) {
    const tr = document.createElement("tr");
    let reasons;
    try {
      reasons = JSON.parse(visit.reasons || "[]").join(", ");
    } catch {
      reasons = "-";
    }

    // Cada célula criada via DOM — nenhum dado do servidor é passado como HTML.
    const badge = el("span", visit.decision, `badge ${visit.decision}`);
    const decisionTd = document.createElement("td");
    decisionTd.append(badge);

    tr.append(
      el("td", visit.created_at),
      el("td", visit.country || "-"),
      el("td", visit.path),
      decisionTd,
      el("td", visit.risk_score),
      el("td", reasons || "-")
    );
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
