import { json } from "../utils/http.js";

export async function handleStats(env) {
  const totals = await env.DB.prepare(
    `SELECT decision, COUNT(*) AS total, ROUND(AVG(risk_score), 1) AS avg_risk
     FROM visits
     WHERE created_at >= datetime('now', '-7 days')
     GROUP BY decision`
  ).all();

  const recent = await env.DB.prepare(
    `SELECT created_at, country, colo, path, decision, risk_score, reasons
     FROM visits
     ORDER BY created_at DESC
     LIMIT 25`
  ).all();

  return json({ window: "7d", totals: totals.results, recent: recent.results });
}
