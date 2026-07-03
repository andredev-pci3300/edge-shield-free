import { hashIp } from "../utils/ip.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function logVisit(env, request, evaluation) {
  const id = crypto.randomUUID();
  const ipHash = await hashIp(evaluation.ip, env.IP_HASH_SALT);
  const requestId = request.headers.get("cf-ray") || crypto.randomUUID();

  await env.DB.prepare(
    `INSERT INTO visits
      (id, request_id, ip_hash, country, colo, path, referer, user_agent, decision, risk_score, reasons)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      id,
      requestId,
      ipHash,
      evaluation.country,
      evaluation.colo,
      evaluation.path,
      evaluation.referer,
      evaluation.userAgent.slice(0, 512),
      evaluation.decision,
      evaluation.riskScore,
      JSON.stringify(evaluation.reasons)
    )
    .run();

  return { id, ipHash };
}

export async function logClientEvent(env, request, body) {
  const ip = request.headers.get("CF-Connecting-IP") || "0.0.0.0";
  const ipHash = await hashIp(ip, env.IP_HASH_SALT);

  // Aceita visitId somente se for UUID válido; valores arbitrários são descartados.
  const visitId = UUID_RE.test(String(body.visitId || "")) ? body.visitId : null;

  await env.DB.prepare(
    `INSERT INTO client_events (id, visit_id, ip_hash, event_type, dwell_ms, payload)
     VALUES (?, ?, ?, ?, ?, ?)`
  )
    .bind(
      crypto.randomUUID(),
      visitId,
      ipHash,
      String(body.eventType || "unknown").slice(0, 64),
      Number(body.dwellMs || 0),
      JSON.stringify(body).slice(0, 2000)
    )
    .run();
}

